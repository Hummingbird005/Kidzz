using Kindergarten.Domain.Enums;

namespace Kindergarten.Domain.Entities;

public abstract class Entity
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public string? CreatedBy { get; set; }
    public string? UpdatedBy { get; set; }
}

public abstract class PublishableEntity : Entity
{
    public ContentStatus Status { get; set; }
    public DateTime? PublishedAt { get; set; }
    /// <summary>Calculated by the database from <see cref="Status"/>.</summary>
    public bool IsPublished { get; private set; }

    public void SetStatus(ContentStatus status, DateTime now, DateTime? publishAt = null)
    {
        Status = status;
        if (status == ContentStatus.Published) PublishedAt = publishAt ?? PublishedAt ?? now;
        else PublishedAt = publishAt;
    }
}

public interface ISluggable
{
    int Id { get; }
    string Slug { get; set; }
}
