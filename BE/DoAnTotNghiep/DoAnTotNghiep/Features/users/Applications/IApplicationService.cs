using DoAnTotNghiep.Common;

namespace DoAnTotNghiep.Features.users.Applications;

public class CvDownloadFileDTO
{
    public string FilePath { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
}

public interface IApplicationService
{
    Task<ServiceResult<object>> ApplyAsync(ApplyJobDTO model, int userId);
    Task<object> GetMineAsync(int userId, int page = 1, int limit = 10, string? status = null, string? q = null);
    Task<ServiceResult<CvDownloadFileDTO>> GetCvForDownloadAsync(int id, int userId, bool isAdmin);
}
