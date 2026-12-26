using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Application.Media;
using Kindergarten.Application.Modules;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.API.Controllers;

public sealed record Lookup(int Id, string Name);
public sealed record Lookups(List<Lookup> Groups, List<Lookup> Educators, List<Lookup> Categories, List<Lookup> Documents, List<Lookup> Events, List<Lookup> Consents);
public sealed record ApprovalRequest(int[] Ids, ApprovalStatus Status);

[ApiController, Route("api/v1/admin"), Authorize(Roles = $"{Roles.SuperAdmin},{Roles.Admin},{Roles.Editor}")]
public sealed class AdminController(IAppDbContext db, ICurrentUser user) : ControllerBase
{
    [HttpGet("dashboard")]
    public Task<DashboardDto> Dashboard([FromServices] DashboardService dashboard, CancellationToken ct) => dashboard.GetAsync(ct);

    /// <summary>Names for drop-downs, available to all staff.</summary>
    [HttpGet("lookups")]
    public async Task<Lookups> Lookups(CancellationToken ct) => new(
        await db.Groups.OrderBy(g => g.SortOrder).Select(g => new Lookup(g.Id, g.Name)).ToListAsync(ct),
        await db.Educators.OrderBy(e => e.FullName).Select(e => new Lookup(e.Id, e.FullName)).ToListAsync(ct),
        await db.EducationalCategories.OrderBy(c => c.SortOrder).Select(c => new Lookup(c.Id, c.Name)).ToListAsync(ct),
        await db.Documents.OrderBy(d => d.Title).Select(d => new Lookup(d.Id, d.Title)).ToListAsync(ct),
        await db.Events.OrderByDescending(e => e.StartsAt).Select(e => new Lookup(e.Id, e.Title)).ToListAsync(ct),
        user.Has(Permissions.Approve)
            ? await db.MediaConsents.OrderBy(c => c.ChildReference).Select(c => new Lookup(c.Id, c.ChildReference + " – " + c.GuardianName)).ToListAsync(ct)
            : []);

    [HttpGet("audit"), Authorize(Policy = Permissions.Audit)]
    public Task<PagedResult<ActivityLogDto>> Audit([FromQuery] ListQuery q, CancellationToken ct)
    {
        var query = db.AuditLogs.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(q.Search))
            query = query.Where(a => a.UserName!.Contains(q.Search) || a.EntityType.Contains(q.Search) || a.Action.Contains(q.Search));
        return query.OrderByDescending(a => a.Id).ToPageAsync(q,
            a => new ActivityLogDto(a.Id, a.Timestamp, a.UserName, a.Action, a.EntityType, a.EntityId, a.Details), ct);
    }

    [HttpGet("settings"), Authorize(Policy = Permissions.Settings)]
    public Task<IReadOnlyList<SettingDto>> Settings([FromServices] SiteSettingsService settings, CancellationToken ct) => settings.AdminAsync(ct);

    [HttpPut("settings"), Authorize(Policy = Permissions.Settings)]
    public async Task<IActionResult> Settings(Dictionary<string, string> values, [FromServices] SiteSettingsService settings, CancellationToken ct)
    {
        await settings.UpdateAsync(values, ct);
        return NoContent();
    }

    [HttpGet("messages"), Authorize(Policy = Permissions.Settings)]
    public Task<PagedResult<ContactMessageDto>> Messages([FromQuery] ListQuery q, [FromServices] ContactService contact, CancellationToken ct) => contact.ListAsync(q, ct);

    [HttpPut("messages/{id:int}/handled"), Authorize(Policy = Permissions.Settings)]
    public async Task<IActionResult> Handled(int id, [FromQuery] bool value, [FromServices] ContactService contact, CancellationToken ct)
    {
        await contact.SetHandledAsync(id, value, ct);
        return NoContent();
    }

    [HttpDelete("messages/{id:int}"), Authorize(Policy = Permissions.Delete)]
    public async Task<IActionResult> DeleteMessage(int id, [FromServices] ContactService contact, CancellationToken ct)
    {
        await contact.DeleteAsync(id, ct);
        return NoContent();
    }
}

[ApiController, Route("api/v1/admin/media"), Authorize(Policy = Permissions.Media)]
public sealed class AdminMediaController(MediaService media) : ControllerBase
{
    private const long MaxRequest = FileRules.MaxVideoBytes + 1024 * 1024;

    [HttpGet]
    public Task<PagedResult<MediaDto>> List([FromQuery] ListQuery q, [FromQuery] MediaKind? kind, [FromQuery] ApprovalStatus? approval, CancellationToken ct) =>
        media.ListAsync(q, kind, approval, ct);

    [HttpGet("{id:int}")]
    public Task<MediaDto> Get(int id, CancellationToken ct) => media.GetAsync(id, ct);

    [HttpPost, RequestSizeLimit(MaxRequest), RequestFormLimits(MultipartBodyLengthLimit = MaxRequest)]
    public async Task<ActionResult<List<MediaDto>>> Upload(List<IFormFile> files, [FromForm] string? title,
        [FromForm] bool containsChildren = true, CancellationToken ct = default)
    {
        if (files.Count is 0 or > 20) return Problem("Trimiteți între 1 și 20 de fișiere.", statusCode: 400);
        var result = new List<MediaDto>();
        foreach (var file in files)
        {
            await using var stream = file.OpenReadStream();
            result.Add(await media.UploadAsync(stream, file.FileName, file.ContentType, files.Count == 1 ? title : null, containsChildren, ct));
        }
        return result;
    }

    [HttpPut("{id:int}")]
    public Task<MediaDto> Update(int id, MediaUpdate input, CancellationToken ct) => media.UpdateAsync(id, input, ct);

    [HttpPost("approval"), Authorize(Policy = Permissions.Approve)]
    public async Task<IActionResult> Approval(ApprovalRequest request, CancellationToken ct) =>
        Ok(new { updated = await media.SetApprovalAsync(request.Ids, request.Status, ct) });

    [HttpDelete("{id:int}"), Authorize(Policy = Permissions.Delete)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await media.DeleteAsync(id, ct);
        return NoContent();
    }
}
