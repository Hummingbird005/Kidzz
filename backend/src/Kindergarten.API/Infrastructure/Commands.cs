using Kindergarten.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.API.Infrastructure;

/// <summary>Operational commands: <c>migrate</c>, <c>seed [--demo]</c>, <c>create-superadmin</c>.</summary>
public static class Commands
{
    public static async Task<bool> TryRunAsync(WebApplication app, string[] args)
    {
        var command = args.FirstOrDefault();
        if (command is not ("migrate" or "seed" or "create-superadmin")) return false;

        using var scope = app.Services.CreateScope();
        var services = scope.ServiceProvider;
        var seeder = services.GetRequiredService<Seeder>();
        if (command == "migrate")
        {
            await services.GetRequiredService<AppDbContext>().Database.MigrateAsync();
            await seeder.SeedAsync();
        }
        else if (command == "seed")
        {
            if (args.Contains("--demo"))
            {
                await seeder.SeedDemoAsync();
                await seeder.SeedFilmAsync(Path.Combine(AppContext.BaseDirectory, "Seed", "film.mp4"));
            }
            else await seeder.SeedAsync();
        }
        else
        {
            var email = Environment.GetEnvironmentVariable("KG_ADMIN_EMAIL");
            var password = Environment.GetEnvironmentVariable("KG_ADMIN_PASSWORD");
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
            {
                Console.Error.WriteLine("Setați variabilele de mediu KG_ADMIN_EMAIL și KG_ADMIN_PASSWORD.");
                Environment.ExitCode = 1;
                return true;
            }
            var error = await seeder.CreateSuperAdminAsync(email, password,
                Environment.GetEnvironmentVariable("KG_ADMIN_NAME") ?? "Administrator");
            if (error is not null)
            {
                Console.Error.WriteLine(error);
                Environment.ExitCode = 1;
                return true;
            }
        }
        Console.WriteLine($"Comanda „{command}” s-a încheiat cu succes.");
        return true;
    }
}
