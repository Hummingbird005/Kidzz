using Kindergarten.Application.Abstractions;
using Kindergarten.Domain.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Kindergarten.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options, ICurrentUser? user = null)
    : IdentityDbContext<ApplicationUser>(options), IAppDbContext
{
    public DbSet<Group> Groups => Set<Group>();
    public DbSet<Educator> Educators => Set<Educator>();
    public DbSet<GroupEducator> GroupEducators => Set<GroupEducator>();
    public DbSet<Gallery> Galleries => Set<Gallery>();
    public DbSet<GalleryImage> GalleryImages => Set<GalleryImage>();
    public DbSet<GalleryVideo> GalleryVideos => Set<GalleryVideo>();
    public DbSet<Announcement> Announcements => Set<Announcement>();
    public DbSet<DailySchedule> DailySchedules => Set<DailySchedule>();
    public DbSet<ScheduleActivity> ScheduleActivities => Set<ScheduleActivity>();
    public DbSet<EducationalCategory> EducationalCategories => Set<EducationalCategory>();
    public DbSet<EducationalProgram> EducationalPrograms => Set<EducationalProgram>();
    public DbSet<EducationalActivity> EducationalActivities => Set<EducationalActivity>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<SiteSetting> SiteSettings => Set<SiteSetting>();
    public DbSet<MediaAsset> MediaAssets => Set<MediaAsset>();
    public DbSet<MediaConsent> MediaConsents => Set<MediaConsent>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    private sealed class UtcConverter() : ValueConverter<DateTime, DateTime>(
        v => v.Kind == DateTimeKind.Local ? v.ToUniversalTime() : v,
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        builder.Properties<DateTime>().HaveConversion<UtcConverter>();
        builder.Properties<string>().HaveMaxLength(450);
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        // Identity columns keep their own defaults; long texts are declared explicitly below.
        model.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }

    public override async Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var changes = new List<(EntityEntry Entry, string Action, string? Details)>();
        foreach (var entry in ChangeTracker.Entries().ToList())
        {
            if (entry.State is not (EntityState.Added or EntityState.Modified or EntityState.Deleted)) continue;
            if (entry.Entity is Entity e)
            {
                if (entry.State == EntityState.Added) (e.CreatedAt, e.CreatedBy) = (now, user?.UserId);
                else if (entry.State == EntityState.Modified) (e.UpdatedAt, e.UpdatedBy) = (now, user?.UserId);
            }
            if (entry.Entity is not (Entity or GroupEducator or MediaAssetConsent)) continue;
            // Only property names are recorded, never values, to keep personal data out of the log.
            var details = entry.State == EntityState.Modified
                ? string.Join(", ", entry.Properties.Where(p => p.IsModified && p.Metadata.Name is not ("UpdatedAt" or "UpdatedBy")).Select(p => p.Metadata.Name))
                : null;
            changes.Add((entry, entry.State switch { EntityState.Added => "create", EntityState.Deleted => "delete", _ => "update" }, details));
        }

        // Changes made without a signed-in user (seeding, retention, public contact form) are not audited.
        if (changes.Count == 0 || user?.UserId is null) return await base.SaveChangesAsync(ct);

        await using var transaction = Database.CurrentTransaction is null ? await Database.BeginTransactionAsync(ct) : null;
        var result = await base.SaveChangesAsync(ct);
        foreach (var (entry, action, details) in changes)
        {
            AuditLogs.Add(new AuditLog
            {
                Timestamp = now, UserId = user.UserId, UserName = user.UserName, Action = action,
                EntityType = entry.Metadata.ClrType.Name,
                EntityId = string.Join("/", entry.Metadata.FindPrimaryKey()!.Properties.Select(p => entry.Property(p.Name).CurrentValue)),
                Details = details is { Length: > 450 } ? details[..450] : details,
            });
        }
        await base.SaveChangesAsync(ct);
        if (transaction is not null) await transaction.CommitAsync(ct);
        return result;
    }
}
