using Kindergarten.Domain.Enums;

namespace Kindergarten.Domain.Entities;

public class MediaAsset : Entity
{
    public Guid PublicId { get; set; } = Guid.NewGuid();
    public MediaKind Kind { get; set; }
    public string Title { get; set; } = "";
    public string AltText { get; set; } = "";
    public string StorageKey { get; set; } = "";
    public string ContentType { get; set; } = "";
    public long SizeBytes { get; set; }
    public int? Width { get; set; }
    public int? Height { get; set; }
    public ApprovalStatus ApprovalStatus { get; set; }
    public DateTime? ApprovedAt { get; set; }
    public string? ApprovedBy { get; set; }
    /// <summary>Defaults to true: a photo is treated as showing children until staff say otherwise.</summary>
    public bool ContainsChildren { get; set; } = true;
    public ICollection<MediaAssetConsent> Consents { get; set; } = [];
}

public class MediaConsent : Entity
{
    /// <summary>Internal code for the child; full names are deliberately not stored.</summary>
    public string ChildReference { get; set; } = "";
    public string GuardianName { get; set; } = "";
    public ConsentScope Scope { get; set; }
    public DateOnly GrantedOn { get; set; }
    public DateOnly? ExpiresOn { get; set; }
    public DateTime? RevokedAt { get; set; }
    public string? Notes { get; set; }
    public ICollection<MediaAssetConsent> Media { get; set; } = [];
}

public class MediaAssetConsent
{
    public int MediaAssetId { get; set; }
    public MediaAsset MediaAsset { get; set; } = null!;
    public int MediaConsentId { get; set; }
    public MediaConsent MediaConsent { get; set; } = null!;
}
