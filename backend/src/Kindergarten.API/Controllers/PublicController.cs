using Kindergarten.Application.Common;
using Kindergarten.Application.Media;
using Kindergarten.Application.Modules;
using Kindergarten.Application.Public;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Kindergarten.API.Controllers;

[ApiController]
[Route("api/v1")]
public sealed class PublicController(PublicContentService content, SiteSettingsService settings) : ControllerBase
{
    [HttpGet("site-settings")]
    public Task<Dictionary<string, string>> Settings(CancellationToken ct) => settings.PublicAsync(ct);

    [HttpGet("groups")]
    public Task<IReadOnlyList<GroupCardDto>> Groups(CancellationToken ct) => content.GroupsAsync(ct);

    [HttpGet("groups/{slug}")]
    public Task<GroupDetailDto> Group(string slug, CancellationToken ct) => content.GroupAsync(slug, ct);

    [HttpGet("galleries")]
    public Task<PagedResult<GalleryCardDto>> Galleries([FromQuery] ListQuery query, [FromQuery] string? group, CancellationToken ct) =>
        content.GalleriesAsync(query, group, ct);

    [HttpGet("galleries/categories")]
    public Task<List<string>> Categories(CancellationToken ct) => content.GalleryCategoriesAsync(ct);

    [HttpGet("galleries/{slug}")]
    public Task<GalleryDetailDto> Gallery(string slug, CancellationToken ct) => content.GalleryAsync(slug, ct);

    [HttpGet("announcements")]
    public Task<PagedResult<AnnouncementCardDto>> Announcements([FromQuery] ListQuery query, CancellationToken ct) => content.AnnouncementsAsync(query, ct);

    [HttpGet("announcements/{slug}")]
    public Task<AnnouncementDetailDto> Announcement(string slug, CancellationToken ct) => content.AnnouncementAsync(slug, ct);

    [HttpGet("schedules")]
    public async Task<ActionResult<ScheduleDto>> Schedule([FromQuery] int? groupId, CancellationToken ct) =>
        await content.ScheduleAsync(groupId, ct) is { } s ? s : NoContent();

    [HttpGet("educational-programs")]
    public Task<CurriculumDto> Programs([FromQuery] int? groupId, CancellationToken ct) => content.CurriculumAsync(groupId, ct);

    [HttpGet("events")]
    public Task<IReadOnlyList<EventDto>> Events([FromQuery] DateTime? from, [FromQuery] DateTime? to, [FromQuery] int? groupId, CancellationToken ct) =>
        content.EventsAsync(from?.ToUniversalTime(), to?.ToUniversalTime(), groupId, ct);

    [HttpGet("documents")]
    public Task<IReadOnlyList<PublicDocumentDto>> Documents(CancellationToken ct) => content.DocumentsAsync(ct);

    [HttpGet("sitemap")]
    public Task<IReadOnlyList<SitemapEntry>> Sitemap(CancellationToken ct) => content.SitemapAsync(ct);

    [HttpPost("contact"), EnableRateLimiting("contact")]
    public async Task<IActionResult> Contact(ContactInput input, [FromServices] ContactService contact, CancellationToken ct)
    {
        await contact.SubmitAsync(input, ct);
        return Accepted();
    }

    /// <summary>Authorised on every call, so revoking a consent takes effect at once.</summary>
    [HttpGet("media/{id:guid}")]
    public async Task<IActionResult> Media(Guid id, [FromQuery] string? size, [FromServices] MediaService media, CancellationToken ct)
    {
        var file = await media.OpenAsync(id, size, ct);
        Response.Headers.CacheControl = file.IsPublic ? "public, max-age=300" : "private, no-store";
        Response.Headers.ContentDisposition = $"inline; filename=\"{file.FileName}\"";
        return File(file.Content, file.ContentType, enableRangeProcessing: true);
    }
}
