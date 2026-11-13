using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnTotNghiep.Migrations
{
    /// <inheritdoc />
    public partial class AddJobPostStructuredFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "location",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true,
                defaultValueSql: "(NULL)",
                oldClrType: typeof(string),
                oldType: "nvarchar(255)",
                oldMaxLength: 255,
                oldNullable: true,
                oldDefaultValueSql: "(NULL)");

            migrationBuilder.AddColumn<string>(
                name: "benefits",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "experience",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "extra_benefits",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "preferred_skills",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "province",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "required_knowledge",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "required_skills",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "tags",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "working_time",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "benefits",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "experience",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "extra_benefits",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "preferred_skills",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "province",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "required_knowledge",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "required_skills",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "tags",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.DropColumn(
                name: "working_time",
                schema: "tuyendung",
                table: "job_posts");

            migrationBuilder.AlterColumn<string>(
                name: "location",
                schema: "tuyendung",
                table: "job_posts",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: true,
                defaultValueSql: "(NULL)",
                oldClrType: typeof(string),
                oldType: "nvarchar(1000)",
                oldMaxLength: 1000,
                oldNullable: true,
                oldDefaultValueSql: "(NULL)");
        }
    }
}
