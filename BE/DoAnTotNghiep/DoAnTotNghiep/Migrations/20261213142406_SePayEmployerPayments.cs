using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnTotNghiep.Migrations
{
    /// <inheritdoc />
    public partial class SePayEmployerPayments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Legacy article/support tables are maintained separately by DbSeeder.
            // Apply the new catalog once; neither receipts nor later admin edits are reseeded.
            migrationBuilder.Sql("""
                UPDATE tuyendung.service_packages
                SET price = CASE LOWER(LTRIM(RTRIM(name)))
                    WHEN 'standard' THEN 0 WHEN 'plus' THEN 10000
                    WHEN 'pro' THEN 12000 WHEN 'ultra' THEN 14000 END
                WHERE LOWER(LTRIM(RTRIM(name))) IN ('standard', 'plus', 'pro', 'ultra');
                """);

            migrationBuilder.AddColumn<DateTime>(
                name: "activated_at",
                schema: "tuyendung",
                table: "transactions",
                type: "datetime2(0)",
                precision: 0,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "expires_at",
                schema: "tuyendung",
                table: "transactions",
                type: "datetime2(0)",
                precision: 0,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "order_code",
                schema: "tuyendung",
                table: "transactions",
                type: "nvarchar(24)",
                maxLength: 24,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "paid_at",
                schema: "tuyendung",
                table: "transactions",
                type: "datetime2(0)",
                precision: 0,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "sepay_account_id",
                schema: "tuyendung",
                table: "transactions",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "payment_receipts",
                schema: "tuyendung",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TransactionId = table.Column<int>(type: "int", nullable: false),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    ReceivedAt = table.Column<DateTime>(type: "datetime2(0)", precision: 0, nullable: false),
                    ReviewReason = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: true),
                    Applied = table.Column<bool>(type: "bit", nullable: false),
                    ReviewedBy = table.Column<int>(type: "int", nullable: true),
                    ReviewedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_payment_receipts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_payment_receipts_transactions_TransactionId",
                        column: x => x.TransactionId,
                        principalSchema: "tuyendung",
                        principalTable: "transactions",
                        principalColumn: "transaction_id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "payment_sync",
                schema: "tuyendung",
                columns: table => new
                {
                    AccountId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CheckedThrough = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_payment_sync", x => x.AccountId);
                });

            migrationBuilder.CreateIndex(
                name: "IX_transactions_order_code",
                schema: "tuyendung",
                table: "transactions",
                column: "order_code",
                unique: true,
                filter: "[order_code] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_transactions_user_id",
                schema: "tuyendung",
                table: "transactions",
                column: "user_id",
                unique: true,
                filter: "[order_code] IS NOT NULL AND [status] = N'pending'");

            migrationBuilder.CreateIndex(
                name: "IX_payment_receipts_TransactionId",
                schema: "tuyendung",
                table: "payment_receipts",
                column: "TransactionId",
                unique: true,
                filter: "[Applied] = 1");

        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "payment_receipts",
                schema: "tuyendung");

            migrationBuilder.DropTable(
                name: "payment_sync",
                schema: "tuyendung");

            migrationBuilder.DropIndex(
                name: "IX_transactions_order_code",
                schema: "tuyendung",
                table: "transactions");

            migrationBuilder.DropIndex(
                name: "IX_transactions_user_id",
                schema: "tuyendung",
                table: "transactions");

            migrationBuilder.DropColumn(
                name: "activated_at",
                schema: "tuyendung",
                table: "transactions");

            migrationBuilder.DropColumn(
                name: "expires_at",
                schema: "tuyendung",
                table: "transactions");

            migrationBuilder.DropColumn(
                name: "order_code",
                schema: "tuyendung",
                table: "transactions");

            migrationBuilder.DropColumn(
                name: "paid_at",
                schema: "tuyendung",
                table: "transactions");

            migrationBuilder.DropColumn(
                name: "sepay_account_id",
                schema: "tuyendung",
                table: "transactions");

        }
    }
}
