namespace DoAnTotNghiep.Features.users.Jobs.DTO
{
    public class JobDto
    {
        public int JobId { get; set; }
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? SalaryRange { get; set; }
        public string? Location { get; set; }
        public string? JobType { get; set; }
        public int ViewCount { get; set; }
        public int EmployerId { get; set; }
        public int? IndustryId { get; set; }
        public string? CategoryName { get; set; }
        public string? CompanyName { get; set; }
        public string? CompanySize { get; set; }
        public string? Address { get; set; }
        public string? Level { get; set; }
        public string? Education { get; set; }
        public int? Quantity { get; set; }
        public string? Images { get; set; }
        public string? Requirements { get; set; }
        public string? Logo { get; set; }
        public string? NameIndustry { get; set; }
        public string? CompanyWebsite { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime? Deadline { get; set; }

        public int? CategoryId { get; set; }
        public string? WorkForm { get; set; }
        public string? Province { get; set; }
        public string? Experience { get; set; }
        public string? Tags { get; set; }
        public string? Benefits { get; set; }
        public string? ExtraBenefits { get; set; }
        public string? RequiredKnowledge { get; set; }
        public string? RequiredSkills { get; set; }
        public string? PreferredSkills { get; set; }
        public string? WorkingTime { get; set; }
        public List<JobCategoryDto> RelatedCategories { get; set; } = new();
    }

    public class JobCategoryDto
    {
        public int CategoryId { get; set; }
        public string? Name { get; set; }
    }
}
