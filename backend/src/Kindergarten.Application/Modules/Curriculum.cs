using System.Linq.Expressions;
using FluentValidation;
using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Modules;

public sealed record CategoryInput(string Name, string Description, string Icon, string Color, int SortOrder);
public sealed record CategoryDto(int Id, string Name, string Description, string Icon, string Color, int SortOrder)
{
    public static CategoryDto From(EducationalCategory c) => new(c.Id, c.Name, c.Description, c.Icon, c.Color, c.SortOrder);
}

public sealed class CategoryValidator : AbstractValidator<CategoryInput>
{
    public CategoryValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Description).NotNull().MaximumLength(1000);
        RuleFor(x => x.Icon).NotEmpty().MaximumLength(30);
        RuleFor(x => x.Color).NotEmpty().MaximumLength(20);
    }
}

public sealed class CategoryService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<CategoryInput> validator)
    : CrudService<EducationalCategory, CategoryInput, CategoryDto>(db, user, clock, validator)
{
    protected override IQueryable<EducationalCategory> Search(IQueryable<EducationalCategory> q, string t) => q.Where(c => c.Name.Contains(t));
    protected override IOrderedQueryable<EducationalCategory> DefaultOrder(IQueryable<EducationalCategory> q) => q.OrderBy(c => c.SortOrder);
    protected override CategoryDto Map(EducationalCategory c) => CategoryDto.From(c);

    protected override Task ApplyAsync(CategoryInput i, EducationalCategory c, CancellationToken ct)
    {
        (c.Name, c.Description, c.Icon, c.Color, c.SortOrder) = (i.Name.Trim(), i.Description, i.Icon, i.Color, i.SortOrder);
        return Task.CompletedTask;
    }

    // Categories are always visible on the public curriculum page.
    protected override Task GuardAsync(EducationalCategory c, CancellationToken ct) =>
        CurrentUser.Has(Permissions.Publish) ? Task.CompletedTask
            : throw new ForbiddenException("Categoriile sunt vizibile public; doar un administrator le poate modifica.");

    protected override async Task BeforeDeleteAsync(EducationalCategory c, CancellationToken ct)
    {
        if (await Db.EducationalActivities.AnyAsync(a => a.CategoryId == c.Id, ct))
            throw new ConflictException("Categoria are activități. Mutați-le sau ștergeți-le mai întâi.");
    }
}

public sealed record ProgramInput(
    string Title, string? Slug, string Description, DateOnly? PeriodStart, DateOnly? PeriodEnd,
    int? DocumentId, int[] GroupIds, ContentStatus Status, DateTime? PublishedAt) : IPublishableInput;

public sealed record ProgramAdminDto(
    int Id, string Title, string Slug, string Description, DateOnly? PeriodStart, DateOnly? PeriodEnd,
    int? DocumentId, int[] GroupIds, ContentStatus Status, DateTime? PublishedAt, int ActivityCount);

public sealed class ProgramValidator : AbstractValidator<ProgramInput>
{
    public ProgramValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Slug).MaximumLength(Slug.MaxLength);
        RuleFor(x => x.Description).NotNull().MaximumLength(4000);
        RuleFor(x => x.GroupIds).NotNull();
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.PeriodEnd).GreaterThanOrEqualTo(x => x.PeriodStart)
            .When(x => x.PeriodStart is not null && x.PeriodEnd is not null)
            .WithMessage("Sfârșitul perioadei trebuie să fie după început.");
    }
}

public sealed class ProgramService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<ProgramInput> validator)
    : CrudService<EducationalProgram, ProgramInput, ProgramAdminDto>(db, user, clock, validator)
{
    protected override IQueryable<EducationalProgram> Query() => Db.EducationalPrograms.Include(p => p.Groups).Include(p => p.Activities);
    protected override IQueryable<EducationalProgram> Search(IQueryable<EducationalProgram> q, string t) => q.Where(p => p.Title.Contains(t));
    protected override Dictionary<string, Expression<Func<EducationalProgram, object?>>> Sorts { get; } =
        new() { ["title"] = p => p.Title, ["periodstart"] = p => p.PeriodStart };

    protected override ProgramAdminDto Map(EducationalProgram p) => new(
        p.Id, p.Title, p.Slug, p.Description, p.PeriodStart, p.PeriodEnd, p.DocumentId,
        p.Groups.Select(g => g.Id).ToArray(), p.Status, p.PublishedAt, p.Activities.Count);

    protected override async Task ApplyAsync(ProgramInput i, EducationalProgram p, CancellationToken ct)
    {
        p.Title = i.Title.Trim();
        p.Slug = await UniqueSlugAsync<EducationalProgram>(i.Slug, i.Title, p.Id, ct);
        (p.Description, p.PeriodStart, p.PeriodEnd) = (i.Description, i.PeriodStart, i.PeriodEnd);
        if (i.DocumentId is not null && !await Db.Documents.AnyAsync(d => d.Id == i.DocumentId, ct)) throw new ConflictException("Documentul nu există.");
        p.DocumentId = i.DocumentId;
        var groups = await Db.Groups.Where(g => i.GroupIds.Contains(g.Id)).ToListAsync(ct);
        p.Groups.Clear();
        foreach (var g in groups) p.Groups.Add(g);
    }
}

public sealed record ActivityInput(int ProgramId, int CategoryId, string Title, string Description, string Objectives, int SortOrder);
public sealed record ActivityDto(int Id, int ProgramId, int CategoryId, string CategoryName, string Title, string Description, string Objectives, int SortOrder)
{
    public static ActivityDto From(EducationalActivity a) =>
        new(a.Id, a.ProgramId, a.CategoryId, a.Category?.Name ?? "", a.Title, a.Description, a.Objectives, a.SortOrder);
}

public sealed class ActivityValidator : AbstractValidator<ActivityInput>
{
    public ActivityValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Description).NotNull().MaximumLength(2000);
        RuleFor(x => x.Objectives).NotNull().MaximumLength(2000);
    }
}

public sealed class ActivityService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<ActivityInput> validator)
    : CrudService<EducationalActivity, ActivityInput, ActivityDto>(db, user, clock, validator)
{
    protected override IQueryable<EducationalActivity> Query() => Db.EducationalActivities.Include(a => a.Category).Include(a => a.Program);
    protected override IQueryable<EducationalActivity> Search(IQueryable<EducationalActivity> q, string t) => q.Where(a => a.Title.Contains(t));
    protected override IQueryable<EducationalActivity> Filter(IQueryable<EducationalActivity> q, ListQuery f) =>
        f.ParentId is null ? q : q.Where(a => a.ProgramId == f.ParentId);
    protected override IOrderedQueryable<EducationalActivity> DefaultOrder(IQueryable<EducationalActivity> q) => q.OrderBy(a => a.SortOrder);
    protected override ActivityDto Map(EducationalActivity a) => ActivityDto.From(a);

    protected override async Task ApplyAsync(ActivityInput i, EducationalActivity a, CancellationToken ct)
    {
        var program = await Db.EducationalPrograms.FindByIdAsync(i.ProgramId, ct) ?? throw new ConflictException("Programul nu există.");
        Guard(program);
        if (!await Db.EducationalCategories.AnyAsync(c => c.Id == i.CategoryId, ct)) throw new ConflictException("Categoria nu există.");
        (a.ProgramId, a.CategoryId, a.Title) = (i.ProgramId, i.CategoryId, i.Title.Trim());
        (a.Description, a.Objectives, a.SortOrder) = (i.Description, i.Objectives, i.SortOrder);
    }

    protected override Task GuardAsync(EducationalActivity a, CancellationToken ct)
    {
        Guard(a.Program);
        return Task.CompletedTask;
    }

    private void Guard(EducationalProgram p)
    {
        if (p.Status == ContentStatus.Published && !CurrentUser.Has(Permissions.Publish))
            throw new ForbiddenException("Programul este publicat; doar un administrator îl poate modifica.");
    }
}
