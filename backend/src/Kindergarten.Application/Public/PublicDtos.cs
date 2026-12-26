using Kindergarten.Application.Media;
using Kindergarten.Application.Modules;
using Kindergarten.Domain.Enums;

namespace Kindergarten.Application.Public;

public sealed record GroupCardDto(int Id, string Name, string Slug, string ShortDescription, int AgeFromYears, int AgeToYears, Mascot Mascot, ImageDto? Image);
public sealed record StaffDto(string FullName, string Title, string Bio, StaffRole Role, ImageDto? Photo);
public sealed record GalleryEventDto(string Title, string Slug, DateTime StartsAt, string Location);
/// <param name="Preview">The first photos, enough for the album mosaic; the full list is in <see cref="GalleryDetailDto"/>.</param>
public sealed record GalleryCardDto(int Id, string Title, string Slug, string Description, string Category, string? GroupName, string? GroupSlug, DateTime? PublishedAt, ImageDto? Cover, int ImageCount, int VideoCount,
    GalleryEventDto? Event, IReadOnlyList<PublicImageDto> Preview);
public sealed record PublicImageDto(int Id, string Caption, ImageDto Image);
public sealed record PublicVideoDto(int Id, VideoProvider Provider, string Title, string? ExternalId, string? Url);
public sealed record GalleryDetailDto(GalleryCardDto Gallery, IReadOnlyList<PublicImageDto> Images, IReadOnlyList<PublicVideoDto> Videos);
public sealed record AnnouncementCardDto(int Id, string Title, string Slug, string Summary, DateTime PublishedAt, bool IsImportant, ImageDto? Image);
public sealed record AnnouncementDetailDto(AnnouncementCardDto Card, string ContentHtml, string AuthorName, string MetaTitle, string MetaDescription, DateTime? UpdatedAt);
public sealed record ScheduleDto(string Name, bool IsGeneral, IReadOnlyList<ScheduleActivityDto> Activities);
public sealed record ProgramActivityDto(string Title, string Description, string Objectives, int CategoryId);
public sealed record ProgramGroupDto(string Name, string Slug);
public sealed record ProgramDto(int Id, string Title, string Slug, string Description, DateOnly? PeriodStart, DateOnly? PeriodEnd,
    IReadOnlyList<ProgramGroupDto> Groups, IReadOnlyList<ProgramActivityDto> Activities, string? DocumentUrl, string? DocumentTitle);
public sealed record CurriculumDto(IReadOnlyList<CategoryDto> Categories, IReadOnlyList<ProgramDto> Programs);
public sealed record EventDto(int Id, string Title, string Slug, string Description, DateTime StartsAt, DateTime? EndsAt, string Location, string? GroupName, ImageDto? Image, IReadOnlyList<EventAlbumDto> Albums);
public sealed record EventAlbumDto(string Title, string Slug, int ImageCount, int VideoCount);
public sealed record PublicDocumentDto(int Id, string Title, string Description, string Url);
public sealed record GroupDetailDto(GroupCardDto Card, string Description, string EducationalInfo, IReadOnlyList<StaffDto> Staff,
    IReadOnlyList<PublicImageDto> Photos, IReadOnlyList<PublicVideoDto> Videos, IReadOnlyList<GalleryCardDto> Galleries,
    ScheduleDto? Schedule, IReadOnlyList<ProgramDto> Programs, IReadOnlyList<CategoryDto> Categories, IReadOnlyList<EventDto> Events);
public sealed record SitemapEntry(string Path, DateTime? UpdatedAt);
