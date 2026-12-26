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

public sealed record GroupInput(
    string Name, string? Slug, string ShortDescription, string Description, string EducationalInfo,
    int AgeFromYears, int AgeToYears, Mascot Mascot, int SortOrder, int? CoverImageId,
    int[] EducatorIds, int[] AssistantIds, ContentStatus Status, DateTime? PublishedAt) : IPublishableInput;

public sealed record GroupAdminDto(
    int Id, string Name, string Slug, string ShortDescription, string Description, string EducationalInfo,
    int AgeFromYears, int AgeToYears, Mascot Mascot, int SortOrder, int? CoverImageId,
    int[] EducatorIds, int[] AssistantIds, ContentStatus Status, DateTime? PublishedAt, ImageDto? CoverImage);

public sealed class GroupValidator : AbstractValidator<GroupInput>
{
    public GroupValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Slug).MaximumLength(Slug.MaxLength);
        RuleFor(x => x.ShortDescription).NotNull().MaximumLength(300);
        RuleFor(x => x.Description).NotNull().MaximumLength(4000);
        RuleFor(x => x.EducationalInfo).NotNull().MaximumLength(4000);
        RuleFor(x => x.AgeFromYears).InclusiveBetween(1, 8);
        RuleFor(x => x.AgeToYears).InclusiveBetween(1, 8).GreaterThanOrEqualTo(x => x.AgeFromYears)
            .WithMessage("Vârsta maximă trebuie să fie cel puțin egală cu cea minimă.");
        RuleFor(x => x.Mascot).IsInEnum();
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.EducatorIds).NotNull();
        RuleFor(x => x.AssistantIds).NotNull();
    }
}

public sealed class GroupService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<GroupInput> validator)
    : CrudService<Group, GroupInput, GroupAdminDto>(db, user, clock, validator)
{
    protected override IQueryable<Group> Query() => Db.Groups.Include(g => g.Staff).Include(g => g.CoverImage);
    protected override IQueryable<Group> Search(IQueryable<Group> q, string t) => q.Where(g => g.Name.Contains(t));
    protected override IOrderedQueryable<Group> DefaultOrder(IQueryable<Group> q) => q.OrderBy(g => g.SortOrder).ThenBy(g => g.Name);
    protected override Dictionary<string, Expression<Func<Group, object?>>> Sorts { get; } =
        new() { ["name"] = g => g.Name, ["sortorder"] = g => g.SortOrder };

    protected override GroupAdminDto Map(Group g) => new(
        g.Id, g.Name, g.Slug, g.ShortDescription, g.Description, g.EducationalInfo, g.AgeFromYears, g.AgeToYears,
        g.Mascot, g.SortOrder, g.CoverImageId,
        g.Staff.Where(s => s.Role == StaffRole.Educator).Select(s => s.EducatorId).ToArray(),
        g.Staff.Where(s => s.Role == StaffRole.Assistant).Select(s => s.EducatorId).ToArray(),
        g.Status, g.PublishedAt, ImageDto.From(g.CoverImage));

    protected override async Task ApplyAsync(GroupInput i, Group g, CancellationToken ct)
    {
        g.Name = i.Name.Trim();
        g.Slug = await UniqueSlugAsync<Group>(i.Slug, i.Name, g.Id, ct);
        (g.ShortDescription, g.Description, g.EducationalInfo) = (i.ShortDescription, i.Description, i.EducationalInfo);
        (g.AgeFromYears, g.AgeToYears, g.Mascot, g.SortOrder) = (i.AgeFromYears, i.AgeToYears, i.Mascot, i.SortOrder);
        g.CoverImageId = await ImageIdAsync(i.CoverImageId, ct);

        var wanted = i.EducatorIds.Distinct().ToDictionary(id => id, _ => StaffRole.Educator);
        foreach (var id in i.AssistantIds) wanted.TryAdd(id, StaffRole.Assistant);
        var ids = wanted.Keys.ToList();
        if (await Db.Educators.CountAsync(e => ids.Contains(e.Id), ct) != ids.Count) throw new ConflictException("Persoana selectată nu există.");
        foreach (var link in g.Staff.ToList())
        {
            if (wanted.Remove(link.EducatorId, out var role)) link.Role = role;
            else g.Staff.Remove(link);
        }
        foreach (var (id, role) in wanted) g.Staff.Add(new GroupEducator { EducatorId = id, Role = role });
    }

    protected override async Task BeforeDeleteAsync(Group g, CancellationToken ct)
    {
        if (await Db.Galleries.AnyAsync(x => x.GroupId == g.Id, ct) || await Db.Events.AnyAsync(x => x.GroupId == g.Id, ct))
            throw new ConflictException("Grupa are galerii sau evenimente asociate. Arhivați-o în loc să o ștergeți.");
        // The group's own timetable goes with it.
        Db.DailySchedules.RemoveRange(Db.DailySchedules.Where(s => s.GroupId == g.Id));
    }
}

public sealed record EducatorInput(string FullName, string Title, string Bio, int? PhotoId);
public sealed record EducatorDto(int Id, string FullName, string Title, string Bio, int? PhotoId, ImageDto? Photo);

public sealed class EducatorValidator : AbstractValidator<EducatorInput>
{
    public EducatorValidator()
    {
        RuleFor(x => x.FullName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Title).NotNull().MaximumLength(150);
        RuleFor(x => x.Bio).NotNull().MaximumLength(2000);
    }
}

public sealed class EducatorService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<EducatorInput> validator)
    : CrudService<Educator, EducatorInput, EducatorDto>(db, user, clock, validator)
{
    protected override IQueryable<Educator> Query() => Db.Educators.Include(e => e.Photo);
    protected override IQueryable<Educator> Search(IQueryable<Educator> q, string t) => q.Where(e => e.FullName.Contains(t));
    protected override IOrderedQueryable<Educator> DefaultOrder(IQueryable<Educator> q) => q.OrderBy(e => e.FullName);
    protected override async Task GuardAsync(Educator e, CancellationToken ct)
    {
        if (!CurrentUser.Has(Permissions.Publish) &&
            await Db.GroupEducators.AnyAsync(x => x.EducatorId == e.Id && x.Group.Status == ContentStatus.Published, ct))
            throw new ForbiddenException("Persoana apare pe site; doar un administrator îi poate modifica datele.");
    }

    protected override EducatorDto Map(Educator e) => new(e.Id, e.FullName, e.Title, e.Bio, e.PhotoId, ImageDto.From(e.Photo));

    protected override async Task ApplyAsync(EducatorInput i, Educator e, CancellationToken ct)
    {
        (e.FullName, e.Title, e.Bio) = (i.FullName.Trim(), i.Title, i.Bio);
        e.PhotoId = await ImageIdAsync(i.PhotoId, ct);
    }
}
