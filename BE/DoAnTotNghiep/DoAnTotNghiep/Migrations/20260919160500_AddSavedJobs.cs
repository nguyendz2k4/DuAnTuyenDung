using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnTotNghiep.Migrations
{
    /// <inheritdoc />
    public partial class AddSavedJobs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "saved_jobs",
                schema: "tuyendung",
                columns: table => new
                {
                    UserId = table.Column<int>(type: "int", nullable: false),
                    JobId = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_saved_jobs", x => new { x.UserId, x.JobId });
                });

            migrationBuilder.CreateIndex(
                name: "IX_transactions_package_id",
                schema: "tuyendung",
                table: "transactions",
                column: "package_id");

            migrationBuilder.AddForeignKey(
                name: "FK_transactions_service_packages_package_id",
                schema: "tuyendung",
                table: "transactions",
                column: "package_id",
                principalSchema: "tuyendung",
                principalTable: "service_packages",
                principalColumn: "package_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_transactions_service_packages_package_id",
                schema: "tuyendung",
                table: "transactions");

            migrationBuilder.DropTable(
                name: "saved_jobs",
                schema: "tuyendung");

            migrationBuilder.DropIndex(
                name: "IX_transactions_package_id",
                schema: "tuyendung",
                table: "transactions");
        }
    }
}
