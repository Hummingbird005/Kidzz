using System.Linq.Expressions;
using FluentValidation;
using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Application.Media;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Modules;

public sealed record EventInput(
    string Title, string? Slug, string Description, DateTime StartsAt, DateTime? EndsAt, string Location,
    int? GroupId, int? ImageId, ContentStatus Status, DateTime? PublishedAt) : IPublishableInput;

public sealed record EventAdminDto(
    int Id, string Title, string Slug, string Description, DateTime StartsAt, DateTime? EndsAt, string Location,
    int? GroupId, string? GroupName, int? ImageId, ContentStatus Status, DateTime? PublishedAt, ImageDto? Image);

public sealed class EventValidator : AbstractValidator<EventInput>
{
    public EventValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Slug).MaximumLength(Slug.MaxLength);
        RuleFor(x => x.Description).NotNull().MaximumLength(4000);
        RuleFor(x => x.Location).NotNull().MaximumLength(200);
        RuleFor(x => x.StartsAt).NotEmpty();
        RuleFor(x => x.EndsAt).GreaterThanOrEqualTo(x => x.StartsAt).When(x => x.EndsAt is not null)
            .WithMessage("Sfârșitul trebuie să fie după început.");
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class EventService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<EventInput> validator)
    : CrudService<Event, EventInput, EventAdminDto>(db, user, clock, validator)
{
    protected override IQueryable<Event> Query() => Db.Events.Include(e => e.Group).Include(e => e.Image);
    protected override IQueryable<Event> Search(IQueryable<Event> q, string t) => q.Where(e => e.Title.Contains(t) || e.Location.Contains(t));
    protected override IQueryable<Event> Filter(IQueryable<Event> q, ListQuery f) => f.GroupId is null ? q : q.Where(e => e.GroupId == f.GroupId);
    protected override IOrderedQueryable<Event> DefaultOrder(IQueryable<Event> q) => q.OrderByDescending(e => e.StartsAt);
    protected override Dictionary<string, Expression<Func<Event, object?>>> Sorts { get; } =
        new() { ["title"] = e => e.Title, ["startsat"] = e => e.StartsAt };

    protected override EventAdminDto Map(Event e) => new(
        e.Id, e.Title, e.Slug, e.Description, e.StartsAt, e.EndsAt, e.Location, e.GroupId, e.Group?.Name,
        e.ImageId, e.Status, e.PublishedAt, ImageDto.From(e.Image));

    protected override async Task ApplyAsync(EventInput i, Event e, CancellationToken ct)
    {
        e.Title = i.Title.Trim();
        e.Slug = await UniqueSlugAsync<Event>(i.Slug, i.Title, e.Id, ct);
        (e.Description, e.Location) = (i.Description, i.Location);
        (e.StartsAt, e.EndsAt) = (i.StartsAt.ToUniversalTime(), i.EndsAt?.ToUniversalTime());
        if (i.GroupId is not null && !await Db.Groups.AnyAsync(g => g.Id == i.GroupId, ct)) throw new ConflictException("Grupa selectată nu există.");
        e.GroupId = i.GroupId;
        e.ImageId = await ImageIdAsync(i.ImageId, ct);
    }

    /// <summary>The albums stay when their event is deleted.</summary>
    protected override async Task BeforeDeleteAsync(Event e, CancellationToken ct)
    {
        foreach (var gallery in await Db.Galleries.Where(g => g.EventId == e.Id).ToListAsync(ct)) gallery.EventId = null;
    }
}

public sealed record DocumentInput(string Title, string Description, int FileId, ContentStatus Status, DateTime? PublishedAt) : IPublishableInput;
public sealed record DocumentDto(int Id, string Title, string Description, int FileId, string Url, ContentStatus Status, DateTime? PublishedAt, bool Cleared);

public sealed class DocumentValidator : AbstractValidator<DocumentInput>
{
    public DocumentValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Description).NotNull().MaximumLength(1000);
        RuleFor(x => x.FileId).GreaterThan(0).WithMessage("Selectați un fișier PDF.");
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class DocumentService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<DocumentInput> validator)
    : CrudService<Document, DocumentInput, DocumentDto>(db, user, clock, validator)
{
    protected override IQueryable<Document> Query() => Db.Documents.Include(d => d.File);
    protected override IQueryable<Document> Search(IQueryable<Document> q, string t) => q.Where(d => d.Title.Contains(t));
    protected override DocumentDto Map(Document d) => new(d.Id, d.Title, d.Description, d.FileId,
        ImageDto.UrlFor(d.File.PublicId), d.Status, d.PublishedAt, d.File.ApprovalStatus == ApprovalStatus.Approved);

    protected override async Task ApplyAsync(DocumentInput i, Document d, CancellationToken ct)
    {
        if (!await Db.MediaAssets.AnyAsync(m => m.Id == i.FileId && m.Kind == MediaKind.Document, ct)) throw new ConflictException("Fișierul PDF nu există.");
        (d.Title, d.Description, d.FileId) = (i.Title.Trim(), i.Description, i.FileId);
    }
}

public sealed record ConsentInput(
    string ChildReference, string GuardianName, ConsentScope Scope, DateOnly GrantedOn, DateOnly? ExpiresOn, bool Revoked, string? Notes);
public sealed record ConsentDto(
    int Id, string ChildReference, string GuardianName, ConsentScope Scope, DateOnly GrantedOn, DateOnly? ExpiresOn,
    bool Revoked, string? Notes, DateTime? RevokedAt, int MediaCount);

public sealed class ConsentValidator : AbstractValidator<ConsentInput>
{
    public ConsentValidator()
    {
        RuleFor(x => x.ChildReference).NotEmpty().MaximumLength(50);
        RuleFor(x => x.GuardianName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Scope).IsInEnum();
        RuleFor(x => x.GrantedOn).NotEmpty();
        RuleFor(x => x.ExpiresOn).GreaterThanOrEqualTo(x => x.GrantedOn).When(x => x.ExpiresOn is not null)
            .WithMessage("Expirarea trebuie să fie după data acordării.");
        RuleFor(x => x.Notes).MaximumLength(1000);
    }
}

public sealed class ConsentService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<ConsentInput> validator)
    : CrudService<MediaConsent, ConsentInput, ConsentDto>(db, user, clock, validator)
{
    protected override IQueryable<MediaConsent> Query() => Db.MediaConsents.Include(c => c.Media);
    protected override IQueryable<MediaConsent> Search(IQueryable<MediaConsent> q, string t) =>
        q.Where(c => c.ChildReference.Contains(t) || c.GuardianName.Contains(t));
    protected override ConsentDto Map(MediaConsent c) => new(c.Id, c.ChildReference, c.GuardianName, c.Scope, c.GrantedOn,
        c.ExpiresOn, c.RevokedAt != null, c.Notes, c.RevokedAt, c.Media.Count);

    protected override Task ApplyAsync(ConsentInput i, MediaConsent c, CancellationToken ct)
    {
        (c.ChildReference, c.GuardianName, c.Scope) = (i.ChildReference.Trim(), i.GuardianName.Trim(), i.Scope);
        (c.GrantedOn, c.ExpiresOn, c.Notes) = (i.GrantedOn, i.ExpiresOn, i.Notes);
        c.RevokedAt = i.Revoked ? c.RevokedAt ?? Clock.UtcNow : null;
        return Task.CompletedTask;
    }

    protected override async Task BeforeDeleteAsync(MediaConsent c, CancellationToken ct)
    {
        // Removing the record must never make a photo public again.
        var ids = c.Media.Select(m => m.MediaAssetId).ToList();
        foreach (var asset in await Db.MediaAssets.Where(a => ids.Contains(a.Id)).ToListAsync(ct))
            asset.ApprovalStatus = ApprovalStatus.Pending;
    }
}
