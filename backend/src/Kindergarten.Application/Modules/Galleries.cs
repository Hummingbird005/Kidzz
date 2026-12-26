using System.Linq.Expressions;
using FluentValidation;
using FluentValidation.Results;
using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Application.Media;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Modules;

public sealed record GalleryInput(
    string Title, string? Slug, string Description, string Category, GalleryVisibility Visibility,
    int? GroupId, int? EventId, int? CoverImageId, ContentStatus Status, DateTime? PublishedAt) : IPublishableInput;

public sealed record GalleryAdminDto(
    int Id, string Title, string Slug, string Description, string Category, GalleryVisibility Visibility,
    int? GroupId, string? GroupName, int? EventId, string? EventTitle, int? CoverImageId, ContentStatus Status, DateTime? PublishedAt,
    int ImageCount, int VideoCount, ImageDto? CoverImage);

public sealed record GalleryItemDto(int Id, int MediaId, string Caption, int SortOrder, ImageDto Image, bool Cleared);
public sealed record GalleryVideoDto(int Id, VideoProvider Provider, string Title, string? ExternalId, string? Url, bool Cleared);
public sealed record GalleryContentDto(IReadOnlyList<GalleryItemDto> Images, IReadOnlyList<GalleryVideoDto> Videos);
public sealed record AddVideoInput(string Title, string? ExternalUrl, int? MediaId);

public sealed class GalleryValidator : AbstractValidator<GalleryInput>
{
    public GalleryValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Slug).MaximumLength(Slug.MaxLength);
        RuleFor(x => x.Description).NotNull().MaximumLength(2000);
        RuleFor(x => x.Category).NotNull().MaximumLength(80);
        RuleFor(x => x.Visibility).IsInEnum();
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class GalleryService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<GalleryInput> validator)
    : CrudService<Gallery, GalleryInput, GalleryAdminDto>(db, user, clock, validator)
{
    protected override IQueryable<Gallery> Query()
    {
        var q = Db.Galleries.Include(g => g.Group).Include(g => g.Event).Include(g => g.CoverImage).Include(g => g.Images).Include(g => g.Videos).AsQueryable();
        return CurrentUser.Has(Permissions.Approve) ? q : q.Where(g => g.Visibility != GalleryVisibility.Restricted);
    }

    protected override IQueryable<Gallery> Search(IQueryable<Gallery> q, string t) => q.Where(g => g.Title.Contains(t) || g.Category.Contains(t));
    protected override IQueryable<Gallery> Filter(IQueryable<Gallery> q, ListQuery f)
    {
        if (f.GroupId is not null) q = q.Where(g => g.GroupId == f.GroupId);
        return string.IsNullOrWhiteSpace(f.Category) ? q : q.Where(g => g.Category == f.Category);
    }

    protected override Dictionary<string, Expression<Func<Gallery, object?>>> Sorts { get; } =
        new() { ["title"] = g => g.Title, ["publishedat"] = g => g.PublishedAt };

    protected override GalleryAdminDto Map(Gallery g) => new(
        g.Id, g.Title, g.Slug, g.Description, g.Category, g.Visibility, g.GroupId, g.Group?.Name, g.EventId, g.Event?.Title, g.CoverImageId,
        g.Status, g.PublishedAt, g.Images.Count, g.Videos.Count, ImageDto.From(g.CoverImage));

    protected override async Task ApplyAsync(GalleryInput i, Gallery g, CancellationToken ct)
    {
        RequireAccess(i.Visibility);
        g.Title = i.Title.Trim();
        g.Slug = await UniqueSlugAsync<Gallery>(i.Slug, i.Title, g.Id, ct);
        (g.Description, g.Category, g.Visibility) = (i.Description, i.Category.Trim(), i.Visibility);
        if (i.GroupId is not null && !await Db.Groups.AnyAsync(x => x.Id == i.GroupId, ct)) throw new ConflictException("Grupa selectată nu există.");
        g.GroupId = i.GroupId;
        if (i.EventId is not null && !await Db.Events.AnyAsync(x => x.Id == i.EventId, ct)) throw new ConflictException("Evenimentul selectat nu există.");
        g.EventId = i.EventId;
        g.CoverImageId = await ImageIdAsync(i.CoverImageId, ct);
    }

    protected override Task GuardAsync(Gallery g, CancellationToken ct)
    {
        RequireAccess(g.Visibility);
        return Task.CompletedTask;
    }

    private void RequireAccess(GalleryVisibility v)
    {
        if (v == GalleryVisibility.Restricted && !CurrentUser.Has(Permissions.Approve)) throw new ForbiddenException();
    }

    private async Task<Gallery> EditableAsync(int id, CancellationToken ct)
    {
        var g = await FindAsync(id, ct);
        if (g.Status == ContentStatus.Published && !CurrentUser.Has(Permissions.Publish))
            throw new ForbiddenException("Galeria este publicată; doar un administrator o poate modifica.");
        return g;
    }

    public async Task<GalleryContentDto> ContentAsync(int id, CancellationToken ct)
    {
        await FindAsync(id, ct);
        var images = await Db.GalleryImages.AsNoTracking().Where(i => i.GalleryId == id)
            .Include(i => i.MediaAsset).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent)
            .OrderBy(i => i.SortOrder).ThenBy(i => i.Id).AsSplitQuery().ToListAsync(ct);
        var videos = await Db.GalleryVideos.AsNoTracking().Where(v => v.GalleryId == id)
            .Include(v => v.MediaAsset!).ThenInclude(m => m.Consents).ThenInclude(c => c.MediaConsent)
            .OrderBy(v => v.SortOrder).ThenBy(v => v.Id).AsSplitQuery().ToListAsync(ct);
        return new(
            images.Select(i => new GalleryItemDto(i.Id, i.MediaAssetId, i.Caption, i.SortOrder, ImageDto.From(i.MediaAsset)!,
                MediaRules.IsCleared(i.MediaAsset, Clock.Today))).ToList(),
            videos.Select(v => new GalleryVideoDto(v.Id, v.Provider, v.Title, v.ExternalId,
                v.MediaAsset is null ? null : ImageDto.UrlFor(v.MediaAsset.PublicId),
                v.MediaAsset is null || MediaRules.IsCleared(v.MediaAsset, Clock.Today))).ToList());
    }

    public async Task AddImagesAsync(int id, int[] mediaIds, CancellationToken ct)
    {
        var g = await EditableAsync(id, ct);
        var next = g.Images.Count == 0 ? 1 : g.Images.Max(i => i.SortOrder) + 1;
        var valid = await Db.MediaAssets.Where(m => mediaIds.Contains(m.Id) && m.Kind == MediaKind.Image).Select(m => m.Id).ToListAsync(ct);
        foreach (var mediaId in mediaIds.Distinct().Where(m => valid.Contains(m) && g.Images.All(i => i.MediaAssetId != m)))
            Db.GalleryImages.Add(new GalleryImage { GalleryId = id, MediaAssetId = mediaId, SortOrder = next++ });
        await Db.SaveChangesAsync(ct);
    }

    public async Task SetCaptionAsync(int id, int itemId, string caption, CancellationToken ct)
    {
        var item = (await EditableAsync(id, ct)).Images.FirstOrDefault(i => i.Id == itemId) ?? throw new NotFoundException();
        item.Caption = caption.Length > 300 ? caption[..300] : caption;
        await Db.SaveChangesAsync(ct);
    }

    public async Task ReorderAsync(int id, int[] itemIds, CancellationToken ct)
    {
        var g = await EditableAsync(id, ct);
        if (itemIds.Length != g.Images.Count || !g.Images.Select(i => i.Id).ToHashSet().SetEquals(itemIds))
            throw new ConflictException("Lista de imagini s-a schimbat. Reîncărcați pagina.");
        foreach (var item in g.Images) item.SortOrder = Array.IndexOf(itemIds, item.Id) + 1;
        await Db.SaveChangesAsync(ct);
    }

    public async Task RemoveImageAsync(int id, int itemId, CancellationToken ct)
    {
        var item = (await EditableAsync(id, ct)).Images.FirstOrDefault(i => i.Id == itemId) ?? throw new NotFoundException();
        Db.GalleryImages.Remove(item);
        await Db.SaveChangesAsync(ct);
    }

    public async Task AddVideoAsync(int id, AddVideoInput input, CancellationToken ct)
    {
        var g = await EditableAsync(id, ct);
        if (string.IsNullOrWhiteSpace(input.Title) || input.Title.Length > 200) throw Invalid("title", "Titlul videoclipului este obligatoriu (maxim 200 de caractere).");
        var video = new GalleryVideo { GalleryId = id, Title = input.Title.Trim(), SortOrder = g.Videos.Count + 1 };
        if (input.MediaId is int mediaId)
        {
            if (!await Db.MediaAssets.AnyAsync(m => m.Id == mediaId && m.Kind == MediaKind.Video, ct)) throw new ConflictException("Videoclipul nu există.");
            video.MediaAssetId = mediaId;
        }
        else if (ExternalVideo.TryParse(input.ExternalUrl, out var provider, out var externalId))
            (video.Provider, video.ExternalId) = (provider, externalId);
        else throw Invalid("externalUrl", "Introduceți un link YouTube sau Vimeo valid (https).");
        Db.GalleryVideos.Add(video);
        await Db.SaveChangesAsync(ct);
    }

    public async Task RemoveVideoAsync(int id, int videoId, CancellationToken ct)
    {
        var video = (await EditableAsync(id, ct)).Videos.FirstOrDefault(v => v.Id == videoId) ?? throw new NotFoundException();
        Db.GalleryVideos.Remove(video);
        await Db.SaveChangesAsync(ct);
    }

    private static ValidationException Invalid(string field, string message) => new([new ValidationFailure(field, message)]);
}
