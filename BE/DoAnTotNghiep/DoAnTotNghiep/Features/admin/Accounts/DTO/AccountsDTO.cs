namespace DoAnTotNghiep.Features.admin.Accounts.DTO
{
    public class AccountsDTO
    {
        public string? Username { get; set; }
        public string? Email { get; set; }
        public required string Password { get; set; }
        public string? Role { get; set; }
    }
}
