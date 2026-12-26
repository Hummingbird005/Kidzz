using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;

namespace Kindergarten.Domain.Rules;

public static class MediaRules
{
    public static bool IsActiveForPublic(MediaConsent c, DateOnly today) =>
        c.Scope == ConsentScope.PublicWebsite && c.RevokedAt is null &&
        c.GrantedOn <= today && (c.ExpiresOn is null || c.ExpiresOn >= today);

    /// <summary>Approval + consent gate. <c>Consents.MediaConsent</c> must be loaded.</summary>
    public static bool IsCleared(MediaAsset asset, DateOnly today) =>
        asset.ApprovalStatus == ApprovalStatus.Approved &&
        (!asset.ContainsChildren ||
         (asset.Consents.Count > 0 && asset.Consents.All(c => IsActiveForPublic(c.MediaConsent, today))));
}
