using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Application.Media;
using Kindergarten.Application.Modules;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Public;

/// <summary>Anonymous reads. Every query filters on published state and every image on consent.</summary>
public sealed class PublicContentService(IAppDbContext db, IClock clock)
{
    private ImageDto? Safe(MediaAsset? m) => m is not null && MediaRules.IsCleared(m, clock.Today) ? ImageDto.From(m) : null;

    // Excludes files that also sit in a non-public gallery, matching MediaService.
    private async Task<HashSet<int>> PrivateMediaAsync(CancellationToken ct) =>
    [
        .. await db.GalleryImages.Where(i => i.Gallery.Visibility != GalleryVisibility.Public).Select(i => i.MediaAssetId).ToListAsync(ct),
        .. await db.GalleryVideos.Where(v => v.Gallery.Visibility != GalleryVisibility.Public && v.MediaAssetId != null)
            .Select(v => v.MediaAssetId!.Value).ToListAsync(ct),
    ];

    private IQueryable<Group> PublishedGroups => db.Groups.AsNoTracking()
        .Where(g => g.Status == ContentStatus.Published)
        .Include(g => g.CoverImage!).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent);

    private GroupCardDto Card(Group g, HashSet<int> hidden) => new(g.Id, g.Name, g.Slug, g.ShortDescription, g.AgeFromYears, g.AgeToYears,
        g.Mascot, g.CoverImage is not null && !hidden.Contains(g.CoverImage.Id) ? Safe(g.CoverImage) : null);

    public async Task<IReadOnlyList<GroupCardDto>> GroupsAsync(CancellationToken ct)
    {
        var hidden = await PrivateMediaAsync(ct);
        var groups = await PublishedGroups.OrderBy(g => g.SortOrder).ThenBy(g => g.Name).AsSplitQuery().ToListAsync(ct);
        return groups.Select(g => Card(g, hidden)).ToList();
    }

    public async Task<GroupDetailDto> GroupAsync(string slug, CancellationToken ct)
    {
        var group = await PublishedGroups
            .Include(g => g.Staff).ThenInclude(s => s.Educator).ThenInclude(e => e.Photo!).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent)
            .AsSplitQuery().FirstOrDefaultAsync(g => g.Slug == slug, ct) ?? throw new NotFoundException();
        var hidden = await PrivateMediaAsync(ct);

        var galleries = await PublishedGalleries.Where(g => g.GroupId == group.Id)
            .OrderByDescending(g => g.PublishedAt).AsSplitQuery().ToListAsync(ct);
        var photos = galleries.SelectMany(g => Images(g, hidden)).Take(12).ToList();
        var videos = galleries.SelectMany(g => Videos(g, hidden)).Take(6).ToList();
        var curriculum = await CurriculumAsync(group.Id, ct);
        var events = await EventsAsync(clock.UtcNow.Date, null, group.Id, ct);

        return new(Card(group, hidden), group.Description, group.EducationalInfo,
            group.Staff.OrderBy(s => s.Role).Select(s => new StaffDto(s.Educator.FullName, s.Educator.Title, s.Educator.Bio, s.Role,
                s.Educator.Photo is not null && !hidden.Contains(s.Educator.Photo.Id) ? Safe(s.Educator.Photo) : null)).ToList(),
            photos, videos, galleries.Select(g => GalleryCard(g, hidden)).ToList(),
            await ScheduleAsync(group.Id, ct), curriculum.Programs, curriculum.Categories, events);
    }

    private IQueryable<Gallery> PublishedGalleries => db.Galleries.AsNoTracking()
        .Where(g => g.Status == ContentStatus.Published && g.Visibility == GalleryVisibility.Public)
        .Include(g => g.Group).Include(g => g.Event)
        .Include(g => g.CoverImage!).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent)
        .Include(g => g.Images).ThenInclude(i => i.MediaAsset).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent)
        .Include(g => g.Videos).ThenInclude(v => v.MediaAsset!).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent);

    private IEnumerable<PublicImageDto> Images(Gallery g, HashSet<int> hidden) =>
        g.Images.OrderBy(i => i.SortOrder).ThenBy(i => i.Id)
            .Where(i => !hidden.Contains(i.MediaAssetId) && MediaRules.IsCleared(i.MediaAsset, clock.Today))
            .Select(i => new PublicImageDto(i.Id, i.Caption, ImageDto.From(i.MediaAsset)!));

    private IEnumerable<PublicVideoDto> Videos(Gallery g, HashSet<int> hidden) =>
        g.Videos.OrderBy(v => v.SortOrder).ThenBy(v => v.Id)
            .Where(v => v.MediaAsset is null || (!hidden.Contains(v.MediaAsset.Id) && MediaRules.IsCleared(v.MediaAsset, clock.Today)))
            .Select(v => new PublicVideoDto(v.Id, v.Provider, v.Title, v.ExternalId,
                v.MediaAsset is null ? null : ImageDto.UrlFor(v.MediaAsset.PublicId)));

    private GalleryCardDto GalleryCard(Gallery g, HashSet<int> hidden)
    {
        var images = Images(g, hidden).ToList();
        var cover = g.CoverImage is not null && !hidden.Contains(g.CoverImage.Id) ? Safe(g.CoverImage) : null;
        var published = g.Group?.Status == ContentStatus.Published ? g.Group : null;
        return new(g.Id, g.Title, g.Slug, g.Description, g.Category, published?.Name, published?.Slug, g.PublishedAt,
            cover ?? images.FirstOrDefault()?.Image, images.Count, Videos(g, hidden).Count(),
            g.Event is { Status: ContentStatus.Published } e ? new(e.Title, e.Slug, e.StartsAt, e.Location) : null,
            // The chosen cover leads the mosaic when it is one of the album's photos.
            images.OrderByDescending(i => cover is not null && i.Image.Url == cover.Url).Take(5).ToList());
    }

    public async Task<PagedResult<GalleryCardDto>> GalleriesAsync(ListQuery q, string? groupSlug, CancellationToken ct)
    {
        var hidden = await PrivateMediaAsync(ct);
        var query = PublishedGalleries;
        if (!string.IsNullOrWhiteSpace(groupSlug)) query = query.Where(g => g.Group!.Slug == groupSlug);
        if (!string.IsNullOrWhiteSpace(q.Category)) query = query.Where(g => g.Category == q.Category);
        if (!string.IsNullOrWhiteSpace(q.Search)) query = query.Where(g => g.Title.Contains(q.Search));
        // Albums follow the date of their event; the others, the date they were published.
        return await query.OrderByDescending(g => g.Event != null && g.Event.Status == ContentStatus.Published ? g.Event.StartsAt : g.PublishedAt).ThenByDescending(g => g.Id).AsSplitQuery()
            .ToPageAsync(q, g => GalleryCard(g, hidden), ct);
    }

    public Task<List<string>> GalleryCategoriesAsync(CancellationToken ct) =>
        db.Galleries.Where(g => g.Status == ContentStatus.Published && g.Visibility == GalleryVisibility.Public && g.Category != "")
            .Select(g => g.Category).Distinct().OrderBy(c => c).ToListAsync(ct);

    public async Task<GalleryDetailDto> GalleryAsync(string slug, CancellationToken ct)
    {
        var g = await PublishedGalleries.AsSplitQuery().FirstOrDefaultAsync(x => x.Slug == slug, ct) ?? throw new NotFoundException();
        var hidden = await PrivateMediaAsync(ct);
        return new(GalleryCard(g, hidden), Images(g, hidden).ToList(), Videos(g, hidden).ToList());
    }

    private IQueryable<Announcement> LiveAnnouncements
    {
        get
        {
            var now = clock.UtcNow;
            return db.Announcements.AsNoTracking()
                .Where(a => a.Status == ContentStatus.Published && a.PublishedAt <= now && (a.ExpiresAt == null || a.ExpiresAt > now))
                .Include(a => a.Image!).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent);
        }
    }

    private AnnouncementCardDto Card(Announcement a, HashSet<int> hidden) => new(a.Id, a.Title, a.Slug, a.Summary, a.PublishedAt!.Value,
        a.IsImportant, a.Image is not null && !hidden.Contains(a.Image.Id) ? Safe(a.Image) : null);

    public async Task<PagedResult<AnnouncementCardDto>> AnnouncementsAsync(ListQuery q, CancellationToken ct)
    {
        var hidden = await PrivateMediaAsync(ct);
        var query = LiveAnnouncements;
        if (!string.IsNullOrWhiteSpace(q.Search)) query = query.Where(a => a.Title.Contains(q.Search) || a.Summary.Contains(q.Search));
        return await query.OrderByDescending(a => a.IsImportant).ThenByDescending(a => a.PublishedAt).AsSplitQuery()
            .ToPageAsync(q, a => Card(a, hidden), ct);
    }

    public async Task<AnnouncementDetailDto> AnnouncementAsync(string slug, CancellationToken ct)
    {
        var a = await LiveAnnouncements.AsSplitQuery().FirstOrDefaultAsync(x => x.Slug == slug, ct) ?? throw new NotFoundException();
        return new(Card(a, await PrivateMediaAsync(ct)), a.ContentHtml, a.AuthorName,
            a.MetaTitle is { Length: > 0 } t ? t : a.Title,
            a.MetaDescription is { Length: > 0 } d ? d : a.Summary, a.UpdatedAt);
    }

    /// <summary>The group's own timetable, falling back to the general one.</summary>
    public async Task<ScheduleDto?> ScheduleAsync(int? groupId, CancellationToken ct)
    {
        var schedules = await db.DailySchedules.AsNoTracking()
            .Where(s => s.Status == ContentStatus.Published && (s.GroupId == null || s.GroupId == groupId))
            .Include(s => s.Activities).ToListAsync(ct);
        var s = schedules.FirstOrDefault(x => x.GroupId == groupId) ?? schedules.FirstOrDefault(x => x.GroupId == null);
        return s is null ? null : new(s.Name, s.GroupId is null,
            s.Activities.OrderBy(a => a.SortOrder).ThenBy(a => a.StartTime).Select(ScheduleActivityDto.From).ToList());
    }

    public async Task<CurriculumDto> CurriculumAsync(int? groupId, CancellationToken ct)
    {
        var categories = await db.EducationalCategories.AsNoTracking().OrderBy(c => c.SortOrder).ToListAsync(ct);
        var query = db.EducationalPrograms.AsNoTracking().Where(p => p.Status == ContentStatus.Published);
        if (groupId is not null) query = query.Where(p => p.Groups.Any(g => g.Id == groupId));
        var programs = await query.Include(p => p.Groups).Include(p => p.Activities)
            .Include(p => p.Document!).ThenInclude(d => d.File)
            .OrderByDescending(p => p.PeriodStart).ThenByDescending(p => p.Id).AsSplitQuery().ToListAsync(ct);

        return new(categories.Select(CategoryDto.From).ToList(), programs.Select(p =>
        {
            var doc = p.Document is { Status: ContentStatus.Published, File.ApprovalStatus: ApprovalStatus.Approved } d ? d : null;
            return new ProgramDto(p.Id, p.Title, p.Slug, p.Description, p.PeriodStart, p.PeriodEnd,
                p.Groups.Where(g => g.Status == ContentStatus.Published).Select(g => new ProgramGroupDto(g.Name, g.Slug)).ToList(),
                p.Activities.OrderBy(a => a.SortOrder).Select(a => new ProgramActivityDto(a.Title, a.Description, a.Objectives, a.CategoryId)).ToList(),
                doc is null ? null : ImageDto.UrlFor(doc.File.PublicId), doc?.Title);
        }).ToList());
    }

    public async Task<IReadOnlyList<EventDto>> EventsAsync(DateTime? from, DateTime? to, int? groupId, CancellationToken ct)
    {
        var query = db.Events.AsNoTracking().Where(e => e.Status == ContentStatus.Published);
        if (from is not null) query = query.Where(e => (e.EndsAt ?? e.StartsAt) >= from);
        if (to is not null) query = query.Where(e => e.StartsAt < to);
        if (groupId is not null) query = query.Where(e => e.GroupId == groupId);
        var events = await query.Include(e => e.Group)
            .Include(e => e.Image!).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent)
            .OrderBy(e => e.StartsAt).Take(200).AsSplitQuery().ToListAsync(ct);
        var hidden = await PrivateMediaAsync(ct);
        var ids = events.Select(e => e.Id).ToList();
        var albums = (await PublishedGalleries.Where(g => g.EventId != null && ids.Contains(g.EventId.Value)).AsSplitQuery().ToListAsync(ct))
            .ToLookup(g => g.EventId, g => new EventAlbumDto(g.Title, g.Slug, Images(g, hidden).Count(), Videos(g, hidden).Count()));
        return events.Select(e => new EventDto(e.Id, e.Title, e.Slug, e.Description, e.StartsAt, e.EndsAt, e.Location, e.Group?.Name,
            e.Image is not null && !hidden.Contains(e.Image.Id) ? Safe(e.Image) : null,
            albums[e.Id].Where(a => a.ImageCount + a.VideoCount > 0).ToList())).ToList();
    }

    public async Task<IReadOnlyList<PublicDocumentDto>> DocumentsAsync(CancellationToken ct)
    {
        var docs = await db.Documents.AsNoTracking()
            .Where(d => d.Status == ContentStatus.Published && d.File.ApprovalStatus == ApprovalStatus.Approved)
            .Include(d => d.File).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent)
            .OrderBy(d => d.Title).ToListAsync(ct);
        return docs.Where(d => MediaRules.IsCleared(d.File, clock.Today))
            .Select(d => new PublicDocumentDto(d.Id, d.Title, d.Description, ImageDto.UrlFor(d.File.PublicId))).ToList();
    }

    public async Task<IReadOnlyList<SitemapEntry>> SitemapAsync(CancellationToken ct)
    {
        var entries = new List<SitemapEntry>();
        entries.AddRange((await PublishedGroups.Select(g => new { g.Slug, g.UpdatedAt }).ToListAsync(ct))
            .Select(g => new SitemapEntry($"/grupe/{g.Slug}", g.UpdatedAt)));
        entries.AddRange((await PublishedGalleries.Select(g => new { g.Slug, g.UpdatedAt }).ToListAsync(ct))
            .Select(g => new SitemapEntry($"/galerie/{g.Slug}", g.UpdatedAt)));
        entries.AddRange((await LiveAnnouncements.Select(a => new { a.Slug, a.UpdatedAt }).ToListAsync(ct))
            .Select(a => new SitemapEntry($"/noutati/{a.Slug}", a.UpdatedAt)));
        return entries;
    }
}
