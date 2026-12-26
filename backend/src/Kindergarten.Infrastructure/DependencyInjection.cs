using Kindergarten.Application.Abstractions;
using Kindergarten.Infrastructure.Media;
using Kindergarten.Infrastructure.Persistence;
using Kindergarten.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Kindergarten.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        // Configuration is read lazily so that test hosts and environment variables are honoured.
        services.AddDbContext<AppDbContext>((sp, o) => o.UseSqlServer(
            sp.GetRequiredService<IConfiguration>().GetConnectionString("Default")
            ?? throw new InvalidOperationException("ConnectionStrings:Default is not configured.")));
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddSingleton<IFileStorage>(sp =>
            new LocalFileStorage(sp.GetRequiredService<IConfiguration>()["Storage:Root"] ?? Path.Combine(AppContext.BaseDirectory, "storage")));
        services.AddSingleton<IImageProcessor, SkiaImageProcessor>();
        services.AddScoped<Seeder>();
        services.AddHostedService<RetentionService>();
        return services;
    }
}
