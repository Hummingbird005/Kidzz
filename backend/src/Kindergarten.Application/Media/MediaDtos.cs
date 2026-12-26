using Kindergarten.Domain.Entities;

namespace Kindergarten.Application.Media;

/// <summary>Public image/video reference. URLs are authorised on every request.</summary>
public sealed record ImageDto(string Url, string ThumbUrl, string Alt, int? Width, int? Height)
{
    public static string UrlFor(Guid id, string size = "full") => $"/api/v1/media/{id}?size={size}";

    public static ImageDto? From(MediaAsset? m) => m is null
        ? null
        : new(UrlFor(m.PublicId), UrlFor(m.PublicId, "thumb"), m.AltText, m.Width, m.Height);
}
