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

public sealed record AnnouncementInput(
    string Title, string? Slug, string Summary, string ContentHtml, DateTime? ExpiresAt, bool IsImportant,
    int? ImageId, string? MetaTitle, string? MetaDescription, ContentStatus Status, DateTime? PublishedAt) : IPublishableInput;

public sealed record AnnouncementAdminDto(
    int Id, string Title, string Slug, string Summary, string ContentHtml, DateTime? ExpiresAt, bool IsImportant,
    int? ImageId, string? MetaTitle, string? MetaDescription, ContentStatus Status, DateTime? PublishedAt,
    string AuthorName, ImageDto? Image);

public sealed class AnnouncementValidator : AbstractValidator<AnnouncementInput>
{
    public AnnouncementValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Slug).MaximumLength(Slug.MaxLength);
        RuleFor(x => x.Summary).NotEmpty().MaximumLength(400);
        RuleFor(x => x.ContentHtml).NotEmpty().MaximumLength(50_000);
        RuleFor(x => x.MetaTitle).MaximumLength(70);
        RuleFor(x => x.MetaDescription).MaximumLength(170);
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.ExpiresAt).GreaterThan(x => x.PublishedAt)
            .When(x => x.ExpiresAt is not null && x.PublishedAt is not null)
            .WithMessage("Data expirării trebuie să fie după data publicării.");
    }
}

public sealed class AnnouncementService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<AnnouncementInput> validator)
    : CrudService<Announcement, AnnouncementInput, AnnouncementAdminDto>(db, user, clock, validator)
{
    protected override IQueryable<Announcement> Query() => Db.Announcements.Include(a => a.Image);
    protected override IQueryable<Announcement> Search(IQueryable<Announcement> q, string t) => q.Where(a => a.Title.Contains(t) || a.Summary.Contains(t));
    protected override Dictionary<string, Expression<Func<Announcement, object?>>> Sorts { get; } =
        new() { ["title"] = a => a.Title, ["publishedat"] = a => a.PublishedAt };

    protected override AnnouncementAdminDto Map(Announcement a) => new(
        a.Id, a.Title, a.Slug, a.Summary, a.ContentHtml, a.ExpiresAt, a.IsImportant, a.ImageId, a.MetaTitle,
        a.MetaDescription, a.Status, a.PublishedAt, a.AuthorName, ImageDto.From(a.Image));

    protected override async Task ApplyAsync(AnnouncementInput i, Announcement a, CancellationToken ct)
    {
        a.Title = i.Title.Trim();
        a.Slug = await UniqueSlugAsync<Announcement>(i.Slug, i.Title, a.Id, ct);
        (a.Summary, a.ContentHtml, a.IsImportant) = (i.Summary, Html.Sanitize(i.ContentHtml), i.IsImportant);
        (a.MetaTitle, a.MetaDescription) = (i.MetaTitle, i.MetaDescription);
        a.ExpiresAt = i.ExpiresAt?.ToUniversalTime();
        a.ImageId = await ImageIdAsync(i.ImageId, ct);
        if (a.Id == 0) a.AuthorName = CurrentUser.DisplayName;
    }
}
