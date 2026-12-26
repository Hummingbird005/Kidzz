using Kindergarten.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Abstractions;

public interface IAppDbContext
{
    DbSet<Group> Groups { get; }
    DbSet<Educator> Educators { get; }
    DbSet<GroupEducator> GroupEducators { get; }
    DbSet<Gallery> Galleries { get; }
    DbSet<GalleryImage> GalleryImages { get; }
    DbSet<GalleryVideo> GalleryVideos { get; }
    DbSet<Announcement> Announcements { get; }
    DbSet<DailySchedule> DailySchedules { get; }
    DbSet<ScheduleActivity> ScheduleActivities { get; }
    DbSet<EducationalCategory> EducationalCategories { get; }
    DbSet<EducationalProgram> EducationalPrograms { get; }
    DbSet<EducationalActivity> EducationalActivities { get; }
    DbSet<Event> Events { get; }
    DbSet<Document> Documents { get; }
    DbSet<SiteSetting> SiteSettings { get; }
    DbSet<MediaAsset> MediaAssets { get; }
    DbSet<MediaConsent> MediaConsents { get; }
    DbSet<ContactMessage> ContactMessages { get; }
    DbSet<AuditLog> AuditLogs { get; }
    DbSet<T> Set<T>() where T : class;
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

public interface ICurrentUser
{
    string? UserId { get; }
    string? UserName { get; }
    string DisplayName { get; }
    bool IsStaff { get; }
    bool Has(string permission);
}

public interface IClock
{
    DateTime UtcNow { get; }
    DateOnly Today => DateOnly.FromDateTime(UtcNow);
}

public sealed class SystemClock : IClock
{
    public DateTime UtcNow => DateTime.UtcNow;
}

public interface IFileStorage
{
    Task SaveAsync(string key, Stream content, CancellationToken ct);
    /// <summary>Returns null when the file does not exist.</summary>
    Stream? OpenRead(string key);
    void DeleteFolder(string folder);
}

public sealed record ImageVariant(string Name, byte[] Data, int Width, int Height);

public interface IImageProcessor
{
    /// <summary>Re-encodes the image (dropping all metadata) into the given maximum sizes.</summary>
    IReadOnlyList<ImageVariant> Process(Stream input, IReadOnlyList<(string Name, int MaxSide)> sizes);
}
