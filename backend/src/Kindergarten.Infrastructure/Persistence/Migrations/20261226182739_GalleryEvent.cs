using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Kindergarten.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class GalleryEvent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "EventId",
                table: "Galleries",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Galleries_EventId",
                table: "Galleries",
                column: "EventId");

            migrationBuilder.AddForeignKey(
                name: "FK_Galleries_Events_EventId",
                table: "Galleries",
                column: "EventId",
                principalTable: "Events",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Galleries_Events_EventId",
                table: "Galleries");

            migrationBuilder.DropIndex(
                name: "IX_Galleries_EventId",
                table: "Galleries");

            migrationBuilder.DropColumn(
                name: "EventId",
                table: "Galleries");
        }
    }
}
