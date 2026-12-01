using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DoAnTotNghiep.Migrations;

public partial class TrackSubscriptionEndAndFeedbackSender : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(name: "subscription_ended", schema: "tuyendung",
            table: "transactions", type: "bit", nullable: false, defaultValue: false);
        migrationBuilder.AddColumn<int>(name: "sender_user_id", schema: "tuyendung",
            table: "seeker_feedback", type: "int", nullable: true);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(name: "subscription_ended", schema: "tuyendung", table: "transactions");
        migrationBuilder.DropColumn(name: "sender_user_id", schema: "tuyendung", table: "seeker_feedback");
    }
}
