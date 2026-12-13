using System.Diagnostics;
using System.Globalization;
using System.Net;
using System.Text;

namespace DoAnTotNghiep.Common;

public sealed class PythonAiHostedService(
    IHostEnvironment environment,
    IConfiguration configuration,
    IHttpClientFactory httpClientFactory,
    ILogger<PythonAiHostedService> logger) : IHostedService, IDisposable
{
    private Process? _process;

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        if (!environment.IsDevelopment())
            return;

        var configuredUrl = configuration["AI_SERVICE_URL"];
        var baseUrl = string.IsNullOrWhiteSpace(configuredUrl) ? "http://127.0.0.1:5000" : configuredUrl.Trim();
        if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var baseUri))
        {
            logger.LogWarning("AI_SERVICE_URL '{BaseUrl}' không hợp lệ; bỏ qua tự động khởi chạy python_service.", baseUrl);
            return;
        }

        if (!string.Equals(baseUri.Host, "localhost", StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(baseUri.Host, "127.0.0.1", StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var healthUri = new Uri($"{baseUri.Scheme}://{baseUri.Authority}/health");
        if (await ProbeHealthAsync(healthUri, TimeSpan.FromMilliseconds(1500), cancellationToken))
        {
            logger.LogInformation("python_service đã chạy sẵn bên ngoài tại {BaseUrl}; không khởi tạo tiến trình trùng lặp.",
                baseUri.GetLeftPart(UriPartial.Authority));
            return;
        }

        var pythonServiceDir = FindPythonServiceDirectory(environment.ContentRootPath, maxParentLevels: 4);
        if (pythonServiceDir == null)
        {
            logger.LogWarning("Không tìm thấy python_service\\app_cv.py từ '{ContentRootPath}'; bỏ qua tự động khởi chạy python_service.",
                environment.ContentRootPath);
            return;
        }

        var venvPython = Path.Combine(pythonServiceDir, "venv", "Scripts", "python.exe");
        var pythonExecutable = File.Exists(venvPython) ? venvPython : "python";
        var port = baseUri.IsDefaultPort
            ? (string.Equals(baseUri.Scheme, "https", StringComparison.OrdinalIgnoreCase) ? 443 : 80)
            : baseUri.Port;

        var startInfo = new ProcessStartInfo
        {
            FileName = pythonExecutable,
            Arguments = "-X utf8 app_cv.py",
            WorkingDirectory = pythonServiceDir,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            StandardOutputEncoding = Encoding.UTF8,
            StandardErrorEncoding = Encoding.UTF8
        };
        startInfo.Environment["PORT"] = port.ToString(CultureInfo.InvariantCulture);
        startInfo.Environment["PYTHONUNBUFFERED"] = "1";

        try
        {
            var process = new Process { StartInfo = startInfo };
            process.OutputDataReceived += (_, args) =>
            {
                if (!string.IsNullOrWhiteSpace(args.Data))
                    logger.LogInformation("[python_service] {Line}", args.Data);
            };
            process.ErrorDataReceived += (_, args) =>
            {
                if (!string.IsNullOrWhiteSpace(args.Data))
                    logger.LogInformation("[python_service] {Line}", args.Data);
            };

            if (!process.Start())
            {
                logger.LogWarning("Không thể khởi chạy tiến trình python_service bằng '{Executable}'.", pythonExecutable);
                process.Dispose();
                return;
            }

            _process = process;
            process.BeginOutputReadLine();
            process.BeginErrorReadLine();
            logger.LogInformation("Đã khởi chạy python_service (PID {Pid}) tại '{WorkingDir}' trên cổng {Port}.",
                process.Id, pythonServiceDir, port);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Không thể khởi chạy tiến trình python_service từ '{WorkingDir}'.", pythonServiceDir);
            return;
        }

        var deadline = DateTime.UtcNow.AddSeconds(8);
        while (DateTime.UtcNow < deadline && !cancellationToken.IsCancellationRequested)
        {
            if (_process is { HasExited: true })
            {
                logger.LogWarning("Tiến trình python_service đã thoát sớm với mã {ExitCode} trước khi sẵn sàng.", _process.ExitCode);
                return;
            }

            if (await ProbeHealthAsync(healthUri, TimeSpan.FromMilliseconds(1500), cancellationToken))
            {
                logger.LogInformation("python_service đã sẵn sàng phục vụ tại {HealthUri}.", healthUri);
                return;
            }

            try
            {
                await Task.Delay(TimeSpan.FromMilliseconds(400), cancellationToken);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                return;
            }
        }

        logger.LogWarning("python_service chưa phản hồi HTTP 200 tại {HealthUri} sau 8 giây; ASP.NET vẫn tiếp tục chạy.", healthUri);
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        TerminateSpawnedProcess();
        return Task.CompletedTask;
    }

    public void Dispose()
    {
        TerminateSpawnedProcess();
    }

    private async Task<bool> ProbeHealthAsync(Uri healthUri, TimeSpan timeout, CancellationToken cancellationToken)
    {
        try
        {
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            cts.CancelAfter(timeout);
            var client = httpClientFactory.CreateClient();
            using var response = await client.GetAsync(healthUri, cts.Token);
            return response.StatusCode == HttpStatusCode.OK;
        }
        catch
        {
            return false;
        }
    }

    private static string? FindPythonServiceDirectory(string contentRootPath, int maxParentLevels)
    {
        var current = new DirectoryInfo(contentRootPath);
        for (int depth = 0; depth <= maxParentLevels && current != null; depth++, current = current.Parent)
        {
            var candidateDir = Path.Combine(current.FullName, "python_service");
            var appScript = Path.Combine(candidateDir, "app_cv.py");
            if (File.Exists(appScript))
                return candidateDir;
        }
        return null;
    }

    private void TerminateSpawnedProcess()
    {
        var process = Interlocked.Exchange(ref _process, null);
        if (process == null)
            return;

        try
        {
            if (!process.HasExited)
            {
                logger.LogInformation("Đang dừng tiến trình python_service (PID {Pid}).", process.Id);
                process.Kill(entireProcessTree: true);
            }
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Bỏ qua lỗi khi dừng tiến trình python_service.");
        }
        finally
        {
            try { process.Dispose(); } catch { /* ignore */ }
        }
    }
}
