using Kindergarten.Domain.Enums;

namespace Kindergarten.Domain.Entities;

public class Group : PublishableEntity, ISluggable
{
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string ShortDescription { get; set; } = "";
    public string Description { get; set; } = "";
    public string EducationalInfo { get; set; } = "";
    public int AgeFromYears { get; set; }
    public int AgeToYears { get; set; }
    public Mascot Mascot { get; set; }
    public int SortOrder { get; set; }
    public int? CoverImageId { get; set; }
    public MediaAsset? CoverImage { get; set; }
    public ICollection<GroupEducator> Staff { get; set; } = [];
    public ICollection<Gallery> Galleries { get; set; } = [];
    public ICollection<EducationalProgram> Programs { get; set; } = [];
}

public class Educator : Entity
{
    public string FullName { get; set; } = "";
    public string Title { get; set; } = "";
    public string Bio { get; set; } = "";
    public int? PhotoId { get; set; }
    public MediaAsset? Photo { get; set; }
    public ICollection<GroupEducator> Groups { get; set; } = [];
}

public class GroupEducator
{
    public int GroupId { get; set; }
    public Group Group { get; set; } = null!;
    public int EducatorId { get; set; }
    public Educator Educator { get; set; } = null!;
    public StaffRole Role { get; set; }
}

public class Gallery : PublishableEntity, ISluggable
{
    public string Title { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Description { get; set; } = "";
    public string Category { get; set; } = "";
    public GalleryVisibility Visibility { get; set; }
    public int? GroupId { get; set; }
    public Group? Group { get; set; }
    /// <summary>The event the photos were taken at, if any.</summary>
    public int? EventId { get; set; }
    public Event? Event { get; set; }
    public int? CoverImageId { get; set; }
    public MediaAsset? CoverImage { get; set; }
    public ICollection<GalleryImage> Images { get; set; } = [];
    public ICollection<GalleryVideo> Videos { get; set; } = [];
}

public class GalleryImage : Entity
{
    public int GalleryId { get; set; }
    public Gallery Gallery { get; set; } = null!;
    public int MediaAssetId { get; set; }
    public MediaAsset MediaAsset { get; set; } = null!;
    public string Caption { get; set; } = "";
    public int SortOrder { get; set; }
}

public class GalleryVideo : Entity
{
    public int GalleryId { get; set; }
    public Gallery Gallery { get; set; } = null!;
    public VideoProvider Provider { get; set; }
    public int? MediaAssetId { get; set; }
    public MediaAsset? MediaAsset { get; set; }
    public string? ExternalId { get; set; }
    public string Title { get; set; } = "";
    public int SortOrder { get; set; }
}

public class Announcement : PublishableEntity, ISluggable
{
    public string Title { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Summary { get; set; } = "";
    public string ContentHtml { get; set; } = "";
    public DateTime? ExpiresAt { get; set; }
    public bool IsImportant { get; set; }
    public int? ImageId { get; set; }
    public MediaAsset? Image { get; set; }
    public string AuthorName { get; set; } = "";
    public string? MetaTitle { get; set; }
    public string? MetaDescription { get; set; }
}

public class DailySchedule : PublishableEntity
{
    public string Name { get; set; } = "";
    /// <summary>Null means the general schedule.</summary>
    public int? GroupId { get; set; }
    public Group? Group { get; set; }
    public ICollection<ScheduleActivity> Activities { get; set; } = [];
}

public class ScheduleActivity : Entity
{
    public int DailyScheduleId { get; set; }
    public DailySchedule DailySchedule { get; set; } = null!;
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public TimeOnly StartTime { get; set; }
    public TimeOnly? EndTime { get; set; }
    public string Icon { get; set; } = "sun";
    public int SortOrder { get; set; }
}

public class EducationalCategory : Entity
{
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Icon { get; set; } = "book";
    public string Color { get; set; } = "mint";
    public int SortOrder { get; set; }
}

public class EducationalProgram : PublishableEntity, ISluggable
{
    public string Title { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Description { get; set; } = "";
    public DateOnly? PeriodStart { get; set; }
    public DateOnly? PeriodEnd { get; set; }
    public int? DocumentId { get; set; }
    public Document? Document { get; set; }
    public ICollection<Group> Groups { get; set; } = [];
    public ICollection<EducationalActivity> Activities { get; set; } = [];
}

public class EducationalActivity : Entity
{
    public int ProgramId { get; set; }
    public EducationalProgram Program { get; set; } = null!;
    public int CategoryId { get; set; }
    public EducationalCategory Category { get; set; } = null!;
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Objectives { get; set; } = "";
    public int SortOrder { get; set; }
}

public class Event : PublishableEntity, ISluggable
{
    public string Title { get; set; } = "";
    public string Slug { get; set; } = "";
    public string Description { get; set; } = "";
    public DateTime StartsAt { get; set; }
    public DateTime? EndsAt { get; set; }
    public string Location { get; set; } = "";
    public int? GroupId { get; set; }
    public Group? Group { get; set; }
    public int? ImageId { get; set; }
    public MediaAsset? Image { get; set; }
    public ICollection<Gallery> Galleries { get; set; } = [];
}

public class Document : PublishableEntity
{
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public int FileId { get; set; }
    public MediaAsset File { get; set; } = null!;
}

public class SiteSetting : Entity
{
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
}

public class ContactMessage : Entity
{
    public string Name { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Phone { get; set; }
    public string Message { get; set; } = "";
    public bool IsHandled { get; set; }
}

public class AuditLog
{
    public long Id { get; set; }
    public DateTime Timestamp { get; set; }
    public string? UserId { get; set; }
    public string? UserName { get; set; }
    public string Action { get; set; } = "";
    public string EntityType { get; set; } = "";
    public string? EntityId { get; set; }
    public string? Details { get; set; }
}
