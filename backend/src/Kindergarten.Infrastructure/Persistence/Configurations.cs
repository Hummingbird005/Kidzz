using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Kindergarten.Infrastructure.Persistence;

internal static class ConfigurationExtensions
{
    public static void Publishable<T>(this EntityTypeBuilder<T> b) where T : PublishableEntity
    {
        b.Property(x => x.IsPublished).HasComputedColumnSql("CAST(CASE WHEN [Status] = 1 THEN 1 ELSE 0 END AS bit)", stored: true);
        b.HasIndex(x => new { x.Status, x.PublishedAt });
    }

    public static void Slugged<T>(this EntityTypeBuilder<T> b) where T : class, ISluggable
    {
        b.Property(x => x.Slug).HasMaxLength(Slug.MaxLength + 10);
        b.HasIndex(x => x.Slug).IsUnique();
    }

    public static void Long<T>(this EntityTypeBuilder<T> b, params System.Linq.Expressions.Expression<Func<T, string?>>[] properties) where T : class
    {
        foreach (var p in properties) b.Property(p).HasMaxLength(-1);
    }

    public static void OptionalImage<T>(this EntityTypeBuilder<T> b, System.Linq.Expressions.Expression<Func<T, MediaAsset?>> nav,
        System.Linq.Expressions.Expression<Func<T, object?>> key) where T : class =>
        b.HasOne(nav).WithMany().HasForeignKey(key).OnDelete(DeleteBehavior.Restrict);
}

internal sealed class GroupConfig : IEntityTypeConfiguration<Group>
{
    public void Configure(EntityTypeBuilder<Group> b)
    {
        b.Publishable(); b.Slugged();
        b.Long(x => x.Description, x => x.EducationalInfo);
        b.OptionalImage(x => x.CoverImage, x => x.CoverImageId);
        b.ToTable(t => t.HasCheckConstraint("CK_Groups_Age", "[AgeFromYears] <= [AgeToYears]"));
    }
}

internal sealed class EducatorConfig : IEntityTypeConfiguration<Educator>
{
    public void Configure(EntityTypeBuilder<Educator> b)
    {
        b.Long(x => x.Bio);
        b.OptionalImage(x => x.Photo, x => x.PhotoId);
    }
}

internal sealed class GroupEducatorConfig : IEntityTypeConfiguration<GroupEducator>
{
    public void Configure(EntityTypeBuilder<GroupEducator> b) => b.HasKey(x => new { x.GroupId, x.EducatorId });
}

internal sealed class GalleryConfig : IEntityTypeConfiguration<Gallery>
{
    public void Configure(EntityTypeBuilder<Gallery> b)
    {
        b.Publishable(); b.Slugged();
        b.Long(x => x.Description);
        b.HasIndex(x => x.Category);
        b.HasOne(x => x.Group).WithMany(g => g.Galleries).HasForeignKey(x => x.GroupId).OnDelete(DeleteBehavior.SetNull);
        // SQL Server allows one cascading path from Groups to Galleries, so EventService clears this link itself.
        b.HasOne(x => x.Event).WithMany(e => e.Galleries).HasForeignKey(x => x.EventId).OnDelete(DeleteBehavior.ClientSetNull);
        b.OptionalImage(x => x.CoverImage, x => x.CoverImageId);
    }
}

internal sealed class GalleryImageConfig : IEntityTypeConfiguration<GalleryImage>
{
    public void Configure(EntityTypeBuilder<GalleryImage> b)
    {
        b.HasIndex(x => new { x.GalleryId, x.MediaAssetId }).IsUnique();
        b.HasOne(x => x.MediaAsset).WithMany().HasForeignKey(x => x.MediaAssetId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class GalleryVideoConfig : IEntityTypeConfiguration<GalleryVideo>
{
    public void Configure(EntityTypeBuilder<GalleryVideo> b) =>
        b.HasOne(x => x.MediaAsset).WithMany().HasForeignKey(x => x.MediaAssetId).OnDelete(DeleteBehavior.Restrict);
}

internal sealed class AnnouncementConfig : IEntityTypeConfiguration<Announcement>
{
    public void Configure(EntityTypeBuilder<Announcement> b)
    {
        b.Publishable(); b.Slugged();
        b.Long(x => x.ContentHtml);
        b.OptionalImage(x => x.Image, x => x.ImageId);
    }
}

internal sealed class ScheduleConfig : IEntityTypeConfiguration<DailySchedule>
{
    public void Configure(EntityTypeBuilder<DailySchedule> b)
    {
        b.Publishable();
        // No filter: SQL Server then allows exactly one NULL, i.e. one general schedule.
        b.HasIndex(x => x.GroupId).IsUnique().HasFilter(null);
        b.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.GroupId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class ScheduleActivityConfig : IEntityTypeConfiguration<ScheduleActivity>
{
    public void Configure(EntityTypeBuilder<ScheduleActivity> b)
    {
        b.HasIndex(x => new { x.DailyScheduleId, x.SortOrder });
        b.ToTable(t => t.HasCheckConstraint("CK_ScheduleActivities_Time", "[EndTime] IS NULL OR [EndTime] > [StartTime]"));
    }
}

internal sealed class CategoryConfig : IEntityTypeConfiguration<EducationalCategory>
{
    public void Configure(EntityTypeBuilder<EducationalCategory> b)
    {
        b.Long(x => x.Description);
        b.HasIndex(x => x.Name).IsUnique();
    }
}

internal sealed class ProgramConfig : IEntityTypeConfiguration<EducationalProgram>
{
    public void Configure(EntityTypeBuilder<EducationalProgram> b)
    {
        b.Publishable(); b.Slugged();
        b.Long(x => x.Description);
        b.HasMany(x => x.Groups).WithMany(g => g.Programs).UsingEntity(j => j.ToTable("ProgramGroups"));
        b.HasOne(x => x.Document).WithMany().HasForeignKey(x => x.DocumentId).OnDelete(DeleteBehavior.SetNull);
    }
}

internal sealed class ActivityConfig : IEntityTypeConfiguration<EducationalActivity>
{
    public void Configure(EntityTypeBuilder<EducationalActivity> b)
    {
        b.Long(x => x.Description, x => x.Objectives);
        b.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class EventConfig : IEntityTypeConfiguration<Event>
{
    public void Configure(EntityTypeBuilder<Event> b)
    {
        b.Publishable(); b.Slugged();
        b.Long(x => x.Description);
        b.HasIndex(x => x.StartsAt);
        b.HasOne(x => x.Group).WithMany().HasForeignKey(x => x.GroupId).OnDelete(DeleteBehavior.SetNull);
        b.OptionalImage(x => x.Image, x => x.ImageId);
        b.ToTable(t => t.HasCheckConstraint("CK_Events_Time", "[EndsAt] IS NULL OR [EndsAt] >= [StartsAt]"));
    }
}

internal sealed class DocumentConfig : IEntityTypeConfiguration<Document>
{
    public void Configure(EntityTypeBuilder<Document> b)
    {
        b.Publishable();
        b.Long(x => x.Description);
        b.HasOne(x => x.File).WithMany().HasForeignKey(x => x.FileId).OnDelete(DeleteBehavior.Restrict);
    }
}

internal sealed class MediaAssetConfig : IEntityTypeConfiguration<MediaAsset>
{
    public void Configure(EntityTypeBuilder<MediaAsset> b)
    {
        b.HasIndex(x => x.PublicId).IsUnique();
        b.HasIndex(x => new { x.Kind, x.ApprovalStatus });
    }
}

internal sealed class MediaAssetConsentConfig : IEntityTypeConfiguration<MediaAssetConsent>
{
    public void Configure(EntityTypeBuilder<MediaAssetConsent> b)
    {
        b.ToTable("MediaAssetConsents");
        b.HasKey(x => new { x.MediaAssetId, x.MediaConsentId });
        b.HasOne(x => x.MediaAsset).WithMany(m => m.Consents).HasForeignKey(x => x.MediaAssetId);
        b.HasOne(x => x.MediaConsent).WithMany(m => m.Media).HasForeignKey(x => x.MediaConsentId);
    }
}

internal sealed class SettingConfig : IEntityTypeConfiguration<SiteSetting>
{
    public void Configure(EntityTypeBuilder<SiteSetting> b)
    {
        b.Property(x => x.Key).HasMaxLength(100);
        b.Long(x => x.Value);
        b.HasIndex(x => x.Key).IsUnique();
    }
}

internal sealed class ContactConfig : IEntityTypeConfiguration<ContactMessage>
{
    public void Configure(EntityTypeBuilder<ContactMessage> b)
    {
        b.Long(x => x.Message);
        b.HasIndex(x => x.CreatedAt);
    }
}

internal sealed class AuditConfig : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> b) => b.HasIndex(x => x.Timestamp);
}
