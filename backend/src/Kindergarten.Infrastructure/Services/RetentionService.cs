using Kindergarten.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Kindergarten.Infrastructure.Services;

/// <summary>Daily purge of data past its retention period.</summary>
public sealed class RetentionService(IServiceScopeFactory scopes, IConfiguration config, ILogger<RetentionService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(24));
        do
        {
            try { await PurgeAsync(ct); }
            catch (Exception e) when (e is not OperationCanceledException) { logger.LogError(e, "Retention purge failed"); }
        }
        while (await timer.WaitForNextTickAsync(ct));
    }

    public async Task PurgeAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var contactLimit = DateTime.UtcNow.AddMonths(-config.GetValue("Retention:ContactMessageMonths", 12));
        var auditLimit = DateTime.UtcNow.AddMonths(-config.GetValue("Retention:AuditLogMonths", 24));
        var messages = await db.ContactMessages.Where(m => m.CreatedAt < contactLimit).ExecuteDeleteAsync(ct);
        var logs = await db.AuditLogs.Where(a => a.Timestamp < auditLimit).ExecuteDeleteAsync(ct);
        if (messages + logs > 0) logger.LogInformation("Retention purge removed {Messages} messages and {Logs} audit entries", messages, logs);
    }
}
