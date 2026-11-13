using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnTotNghiep.Migrations
{
    /// <inheritdoc />
    public partial class AddEmployerApprovalAndExtendedProfile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "approval_status",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "approved");

            migrationBuilder.AddColumn<string>(
                name: "average_age",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "business_sectors",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "company_benefits",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "company_images",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "founded_year",
                schema: "tuyendung",
                table: "employers",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "is_profile_completed",
                schema: "tuyendung",
                table: "employers",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<double>(
                name: "latitude",
                schema: "tuyendung",
                table: "employers",
                type: "float",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "longitude",
                schema: "tuyendung",
                table: "employers",
                type: "float",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "main_industry",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "map_embed_url",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "mission",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(max)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "vision",
                schema: "tuyendung",
                table: "employers",
                type: "nvarchar(max)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "approval_status",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "average_age",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "business_sectors",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "company_benefits",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "company_images",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "founded_year",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "is_profile_completed",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "latitude",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "longitude",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "main_industry",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "map_embed_url",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "mission",
                schema: "tuyendung",
                table: "employers");

            migrationBuilder.DropColumn(
                name: "vision",
                schema: "tuyendung",
                table: "employers");
        }
    }
}
