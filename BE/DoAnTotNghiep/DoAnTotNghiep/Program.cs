using DoAnTotNghiep.Models;
using DoAnTotNghiep.Features.admin.Accounts;
using DoAnTotNghiep.Features.admin.JobPosts;
using DoAnTotNghiep.Features.users.Applications;
using DoAnTotNghiep.Features.users.Auth;
using DoAnTotNghiep.Features.users.Companies;
using DoAnTotNghiep.Features.users.Jobs;
using DoAnTotNghiep.Features.users.Packages;
using DoAnTotNghiep.Features.users.Packages.Payments;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient();
builder.Services.AddHttpClient<DoAnTotNghiep.Common.InternalAiClient>(client =>
{
    client.BaseAddress = new Uri(builder.Configuration["AI_SERVICE_URL"] ?? "http://127.0.0.1:5000");
    client.Timeout = TimeSpan.FromSeconds(90);
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"))
);

builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireLowercase = false;
    options.Password.RequireDigit = false;
    options.Password.RequiredLength = 6;
})
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

var jwtKey = builder.Configuration["Jwt:Key"] ?? "saoanhlaideptraivay-nguyen2k4";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "TuyenDungApp";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "TuyenDungClient";

builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                if (!int.TryParse(context.Principal?.FindFirst("UserId")?.Value, out int userId))
                {
                    context.Fail("Tài khoản không còn hoạt động.");
                    return;
                }

                var domainUser = await db.DomainUsers.AsNoTracking()
                    .FirstOrDefaultAsync(u => u.UserId == userId && u.Status == 1);
                if (domainUser == null)
                {
                    context.Fail("Tài khoản không còn hoạt động.");
                    return;
                }

                if (!string.IsNullOrEmpty(domainUser.IdentityUserId) &&
                    context.Principal?.Identity is System.Security.Claims.ClaimsIdentity claimsIdentity)
                {
                    var dbRoles = await (from ur in db.UserRoles.AsNoTracking()
                                         join r in db.Roles.AsNoTracking() on ur.RoleId equals r.Id
                                         where ur.UserId == domainUser.IdentityUserId && r.Name != null
                                         select r.Name!).ToListAsync();
                    foreach (var role in dbRoles)
                    {
                        if (!claimsIdentity.HasClaim(System.Security.Claims.ClaimTypes.Role, role))
                        {
                            claimsIdentity.AddClaim(new System.Security.Claims.Claim(System.Security.Claims.ClaimTypes.Role, role));
                        }
                    }
                }
            }
        };
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    })
    .AddGoogle(options =>
    {
        options.ClientId = builder.Configuration["Authentication:Google:ClientId"]!;
        options.ClientSecret = builder.Configuration["Authentication:Google:ClientSecret"]!;
        options.SignInScheme = IdentityConstants.ExternalScheme;
        options.Scope.Add("profile");
        options.SaveTokens = true;
        options.Events.OnCreatingTicket = ctx =>
        {
            if (ctx.User.TryGetProperty("picture", out var pictureProp))
            {
                var picture = pictureProp.GetString();
                if (!string.IsNullOrEmpty(picture))
                    ctx.Identity?.AddClaim(new System.Security.Claims.Claim("picture", picture));
            }
            return Task.CompletedTask;
        };
    });

builder.Services.AddAutoMapper(typeof(Program));
builder.Services.AddScoped<IJobPostService, JobPostService>();
builder.Services.AddScoped<IPackageService, PackageService>();
builder.Services.AddSingleton<SePayConnection>();
builder.Services.AddHttpClient<SePayReader>(client =>
{
    client.BaseAddress = new Uri("https://userapi.sepay.vn/v2/");
    client.Timeout = TimeSpan.FromSeconds(15);
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false })
  .RemoveAllLoggers();
builder.Services.AddHostedService<PaymentWorker>();
builder.Services.AddScoped<IEmployerService, EmployerService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IJobQueryService, JobQueryService>();
builder.Services.AddScoped<IApplicationService, ApplicationService>();
builder.Services.AddScoped<DoAnTotNghiep.Features.admin.Applications.ScreeningProcessor>();
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddHostedService<DoAnTotNghiep.Common.PythonAiHostedService>();
}
builder.Services.AddHostedService<DoAnTotNghiep.Features.admin.Applications.ScreeningWorker>();
builder.Services.AddScoped<IAdminUserService, AdminUserService>();

if (!string.IsNullOrWhiteSpace(builder.Configuration["Authentication:Facebook:AppId"]) &&
    !string.IsNullOrWhiteSpace(builder.Configuration["Authentication:Facebook:AppSecret"]))
{
    builder.Services.AddAuthentication().AddOAuth("Facebook", options =>
    {
        options.ClientId = builder.Configuration["Authentication:Facebook:AppId"]!;
        options.ClientSecret = builder.Configuration["Authentication:Facebook:AppSecret"]!;
        options.SignInScheme = IdentityConstants.ExternalScheme;
        options.CallbackPath = "/signin-facebook";
        options.AuthorizationEndpoint = "https://www.facebook.com/dialog/oauth";
        options.TokenEndpoint = "https://graph.facebook.com/oauth/access_token";
        options.UserInformationEndpoint = "https://graph.facebook.com/me?fields=id,name,email";
        options.Scope.Add("email");
        options.Events.OnCreatingTicket = async context =>
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, context.Options.UserInformationEndpoint);
            request.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", context.AccessToken);
            using var response = await context.Backchannel.SendAsync(request, context.HttpContext.RequestAborted);
            response.EnsureSuccessStatusCode();
            using var json = System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            foreach (var (field, claim) in new[] { ("id", System.Security.Claims.ClaimTypes.NameIdentifier),
                ("name", System.Security.Claims.ClaimTypes.Name), ("email", System.Security.Claims.ClaimTypes.Email) })
                if (json.RootElement.TryGetProperty(field, out var value) && !string.IsNullOrWhiteSpace(value.GetString()))
                    context.Identity!.AddClaim(new System.Security.Claims.Claim(claim, value.GetString()!));
        };
    });
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins(
                "http://192.168.1.4:3000",
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:3001",
                "http://127.0.0.1:3001",
                "http://localhost:5173"
              )
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});


builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseRouting();      
app.UseCors("AllowReactApp"); 
app.UseAuthentication(); 
app.UseAuthorization();  
app.MapControllers();
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    try
    {
        await DoAnTotNghiep.Data.DbSeeder.SeedAdminUserAsync(services);
        Console.WriteLine("Seed data Admin thanh cong!");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Da xay ra loi khi seed du lieu: {ex.Message}");
    }
}
app.Run();
