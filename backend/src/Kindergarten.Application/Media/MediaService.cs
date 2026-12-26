using FluentValidation;
using FluentValidation.Results;
using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Media;

public sealed record MediaDto(
    int Id, Guid PublicId, MediaKind Kind, string Title, string AltText, string Url, string ThumbUrl,
    long SizeBytes, ApprovalStatus ApprovalStatus, bool ContainsChildren, int[] ConsentIds,
    bool Cleared, DateTime CreatedAt);

public sealed record MediaUpdate(string Title, string AltText, bool ContainsChildren, int[] ConsentIds);

public sealed record MediaFile(Stream Content, string ContentType, bool IsPublic, string FileName);

public sealed class MediaService(IAppDbContext db, ICurrentUser user, IClock clock, IFileStorage storage, IImageProcessor images)
{
    private static readonly (string, int)[] Sizes = [("thumb", 480), ("medium", 1200), ("full", 2200)];

    private IQueryable<MediaAsset> Assets => db.MediaAssets.Include(m => m.Consents).ThenInclude(c => c.MediaConsent);

    private MediaDto Map(MediaAsset m) => new(
        m.Id, m.PublicId, m.Kind, m.Title, m.AltText, ImageDto.UrlFor(m.PublicId),
        ImageDto.UrlFor(m.PublicId, "thumb"), m.SizeBytes, m.ApprovalStatus, m.ContainsChildren,
        m.Consents.Select(c => c.MediaConsentId).ToArray(), MediaRules.IsCleared(m, clock.Today), m.CreatedAt);

    public Task<PagedResult<MediaDto>> ListAsync(ListQuery q, MediaKind? kind, ApprovalStatus? approval, CancellationToken ct)
    {
        var query = Assets.AsNoTracking();
        if (!user.Has(Permissions.Approve))
            query = query.Where(m => !db.GalleryImages.Any(i => i.MediaAssetId == m.Id && i.Gallery.Visibility == GalleryVisibility.Restricted)
                                  && !db.GalleryVideos.Any(v => v.MediaAssetId == m.Id && v.Gallery.Visibility == GalleryVisibility.Restricted));
        if (kind is not null) query = query.Where(m => m.Kind == kind);
        if (approval is not null) query = query.Where(m => m.ApprovalStatus == approval);
        if (!string.IsNullOrWhiteSpace(q.Search)) query = query.Where(m => m.Title.Contains(q.Search) || m.AltText.Contains(q.Search));
        return query.OrderByDescending(m => m.Id).AsSplitQuery().ToPageAsync(q, Map, ct);
    }

    public async Task<MediaDto> GetAsync(int id, CancellationToken ct) => Map(await FindAsync(id, ct));

    private async Task<MediaAsset> FindAsync(int id, CancellationToken ct) =>
        await Assets.FirstOrDefaultAsync(m => m.Id == id, ct) ?? throw new NotFoundException();

    public async Task<MediaDto> UploadAsync(Stream content, string fileName, string contentType, string? title,
        bool containsChildren, CancellationToken ct)
    {
        var header = new byte[16];
        var read = await content.ReadAtLeastAsync(header, header.Length, false, ct);
        content.Position = 0;
        var error = FileRules.Validate(fileName, contentType, content.Length, header[..read], out var kind, out var mime, out var ext);
        if (error is not null) throw new ValidationException([new ValidationFailure("file", $"{Path.GetFileName(fileName)}: {error}")]);

        var asset = new MediaAsset
        {
            Kind = kind,
            Title = Truncate(string.IsNullOrWhiteSpace(title) ? Path.GetFileNameWithoutExtension(fileName) : title.Trim(), 200),
            // Only an approver may declare that a picture shows no children.
            ContainsChildren = kind != MediaKind.Document && (containsChildren || !user.Has(Permissions.Approve)),
            ContentType = mime,
        };
        asset.StorageKey = asset.PublicId.ToString("N");

        if (kind == MediaKind.Image)
        {
            IReadOnlyList<ImageVariant> variants;
            try { variants = images.Process(content, Sizes); }
            catch (InvalidDataException e) { throw new ValidationException([new ValidationFailure("file", e.Message)]); }
            foreach (var v in variants)
            {
                using var ms = new MemoryStream(v.Data);
                await storage.SaveAsync($"{asset.StorageKey}/{v.Name}.webp", ms, ct);
            }
            var full = variants.Single(v => v.Name == "full");
            (asset.Width, asset.Height, asset.SizeBytes, asset.ContentType) = (full.Width, full.Height, full.Data.Length, "image/webp");
        }
        else
        {
            asset.SizeBytes = content.Length;
            await storage.SaveAsync($"{asset.StorageKey}/file{ext}", content, ct);
        }

        db.MediaAssets.Add(asset);
        try { await db.SaveChangesAsync(ct); }
        catch { storage.DeleteFolder(asset.StorageKey); throw; }
        return Map(asset);
    }

    public async Task<MediaDto> UpdateAsync(int id, MediaUpdate input, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(input.Title) || input.Title.Length > 200 || input.AltText.Length > 300)
            throw new ValidationException([new ValidationFailure("title", "Titlul este obligatoriu (maxim 200 de caractere; textul alternativ maxim 300).")]);
        var asset = await FindAsync(id, ct);
        var wanted = (input.ConsentIds ?? []).Distinct().ToArray();
        var changesConsent = asset.ContainsChildren != input.ContainsChildren ||
                             !asset.Consents.Select(c => c.MediaConsentId).Order().SequenceEqual(wanted.Order());
        if (changesConsent && !user.Has(Permissions.Approve)) throw new ForbiddenException("Doar un administrator poate modifica datele de consimțământ.");
        if (!changesConsent && asset.ApprovalStatus == ApprovalStatus.Approved && !user.Has(Permissions.Publish))
            throw new ForbiddenException("Fișierul este deja aprobat.");

        (asset.Title, asset.AltText, asset.ContainsChildren) = (input.Title.Trim(), input.AltText.Trim(), input.ContainsChildren);
        if (changesConsent)
        {
            if (await db.MediaConsents.CountAsync(c => wanted.Contains(c.Id), ct) != wanted.Length)
                throw new ConflictException("Consimțământ inexistent.");
            foreach (var link in asset.Consents.Where(c => !wanted.Contains(c.MediaConsentId)).ToList()) asset.Consents.Remove(link);
            foreach (var consentId in wanted.Where(w => asset.Consents.All(c => c.MediaConsentId != w)))
                asset.Consents.Add(new MediaAssetConsent { MediaConsentId = consentId });
        }
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task<int> SetApprovalAsync(int[] ids, ApprovalStatus status, CancellationToken ct)
    {
        var assets = await db.MediaAssets.Where(m => ids.Contains(m.Id)).ToListAsync(ct);
        foreach (var a in assets)
        {
            a.ApprovalStatus = status;
            a.ApprovedAt = status == ApprovalStatus.Approved ? clock.UtcNow : null;
            a.ApprovedBy = status == ApprovalStatus.Approved ? user.UserId : null;
        }
        await db.SaveChangesAsync(ct);
        return assets.Count;
    }

    /// <summary>Permanently erases the file and every reference to it.</summary>
    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var asset = await FindAsync(id, ct);
        foreach (var g in await db.Groups.Where(x => x.CoverImageId == id).ToListAsync(ct)) g.CoverImageId = null;
        foreach (var g in await db.Galleries.Where(x => x.CoverImageId == id).ToListAsync(ct)) g.CoverImageId = null;
        foreach (var a in await db.Announcements.Where(x => x.ImageId == id).ToListAsync(ct)) a.ImageId = null;
        foreach (var e in await db.Events.Where(x => x.ImageId == id).ToListAsync(ct)) e.ImageId = null;
        foreach (var e in await db.Educators.Where(x => x.PhotoId == id).ToListAsync(ct)) e.PhotoId = null;
        db.GalleryImages.RemoveRange(db.GalleryImages.Where(x => x.MediaAssetId == id));
        db.GalleryVideos.RemoveRange(db.GalleryVideos.Where(x => x.MediaAssetId == id));
        var documents = await db.Documents.Where(x => x.FileId == id).ToListAsync(ct);
        var documentIds = documents.Select(d => d.Id).ToList();
        foreach (var p in await db.EducationalPrograms.Where(p => p.DocumentId != null && documentIds.Contains(p.DocumentId.Value)).ToListAsync(ct))
            p.DocumentId = null;
        db.Documents.RemoveRange(documents);
        var publicId = asset.PublicId.ToString();
        foreach (var s in await db.SiteSettings.Where(s => s.Value == publicId).ToListAsync(ct)) s.Value = "";
        db.MediaAssets.Remove(asset);
        await db.SaveChangesAsync(ct);
        storage.DeleteFolder(asset.StorageKey);
    }

    /// <summary>The single authorisation point for every stored byte.</summary>
    public async Task<MediaFile> OpenAsync(Guid publicId, string? size, CancellationToken ct)
    {
        var asset = await Assets.AsNoTracking().FirstOrDefaultAsync(m => m.PublicId == publicId, ct) ?? throw new NotFoundException();
        var isPublic = await IsPublicAsync(asset, ct);
        if (!isPublic)
        {
            // 404 rather than 403, so the existence of a private file is not revealed.
            if (!user.IsStaff) throw new NotFoundException();
            if (!user.Has(Permissions.Approve) && await InRestrictedGalleryAsync(asset.Id, ct)) throw new NotFoundException();
        }

        var variant = size is "thumb" or "medium" ? size : "full";
        var ext = asset.ContentType switch { "video/mp4" => ".mp4", "video/webm" => ".webm", "application/pdf" => ".pdf", _ => ".webp" };
        var file = asset.Kind == MediaKind.Image ? $"{variant}.webp" : $"file{ext}";
        var stream = storage.OpenRead($"{asset.StorageKey}/{file}") ?? throw new NotFoundException();
        // Photo titles default to the uploaded file name, which may name a child: never send it out.
        var name = asset.Kind == MediaKind.Document ? Slug.From(asset.Title) : asset.PublicId.ToString("N");
        return new(stream, asset.ContentType, isPublic, name + ext);
    }

    private Task<bool> InRestrictedGalleryAsync(int id, CancellationToken ct) =>
        db.MediaAssets.AnyAsync(m => m.Id == id &&
            (db.GalleryImages.Any(i => i.MediaAssetId == id && i.Gallery.Visibility == GalleryVisibility.Restricted) ||
             db.GalleryVideos.Any(v => v.MediaAssetId == id && v.Gallery.Visibility == GalleryVisibility.Restricted)), ct);

    public async Task<bool> IsPublicAsync(MediaAsset asset, CancellationToken ct)
    {
        if (!MediaRules.IsCleared(asset, clock.Today)) return false;
        var id = asset.Id;
        var now = clock.UtcNow;
        var publicId = asset.PublicId.ToString();

        // A photo placed in any non-public gallery is never served anonymously.
        if (await db.GalleryImages.AnyAsync(i => i.MediaAssetId == id && i.Gallery.Visibility != GalleryVisibility.Public, ct) ||
            await db.GalleryVideos.AnyAsync(v => v.MediaAssetId == id && v.Gallery.Visibility != GalleryVisibility.Public, ct))
            return false;

        return
            await db.Galleries.AnyAsync(g => g.Status == ContentStatus.Published && g.Visibility == GalleryVisibility.Public &&
                (g.CoverImageId == id || g.Images.Any(i => i.MediaAssetId == id) || g.Videos.Any(v => v.MediaAssetId == id)), ct) ||
            await db.Groups.AnyAsync(g => g.Status == ContentStatus.Published &&
                (g.CoverImageId == id || g.Staff.Any(s => s.Educator.PhotoId == id)), ct) ||
            await db.Announcements.AnyAsync(a => a.ImageId == id && a.Status == ContentStatus.Published &&
                a.PublishedAt <= now && (a.ExpiresAt == null || a.ExpiresAt > now), ct) ||
            await db.Events.AnyAsync(e => e.ImageId == id && e.Status == ContentStatus.Published, ct) ||
            await db.Documents.AnyAsync(d => d.FileId == id && d.Status == ContentStatus.Published, ct) ||
            await db.SiteSettings.AnyAsync(s => s.Value == publicId, ct);
    }

    private static string Truncate(string s, int max) => s.Length <= max ? s : s[..max];
}
