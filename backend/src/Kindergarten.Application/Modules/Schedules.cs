using FluentValidation;
using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Modules;

public sealed record ScheduleInput(string Name, int? GroupId, ContentStatus Status, DateTime? PublishedAt) : IPublishableInput;
public sealed record ScheduleAdminDto(int Id, string Name, int? GroupId, string? GroupName, ContentStatus Status, DateTime? PublishedAt, int ActivityCount);

public sealed class ScheduleValidator : AbstractValidator<ScheduleInput>
{
    public ScheduleValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Status).IsInEnum();
    }
}

public sealed class ScheduleService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<ScheduleInput> validator)
    : CrudService<DailySchedule, ScheduleInput, ScheduleAdminDto>(db, user, clock, validator)
{
    protected override IQueryable<DailySchedule> Query() => Db.DailySchedules.Include(s => s.Group).Include(s => s.Activities);
    protected override IQueryable<DailySchedule> Search(IQueryable<DailySchedule> q, string t) => q.Where(s => s.Name.Contains(t));
    protected override IOrderedQueryable<DailySchedule> DefaultOrder(IQueryable<DailySchedule> q) => q.OrderBy(s => s.GroupId);
    protected override ScheduleAdminDto Map(DailySchedule s) =>
        new(s.Id, s.Name, s.GroupId, s.Group?.Name, s.Status, s.PublishedAt, s.Activities.Count);

    protected override async Task ApplyAsync(ScheduleInput i, DailySchedule s, CancellationToken ct)
    {
        if (i.GroupId is not null && !await Db.Groups.AnyAsync(g => g.Id == i.GroupId, ct)) throw new ConflictException("Grupa selectată nu există.");
        if (await Db.DailySchedules.AnyAsync(x => x.GroupId == i.GroupId && x.Id != s.Id, ct))
            throw new ConflictException(i.GroupId is null ? "Există deja un orar general." : "Grupa are deja un orar.");
        (s.Name, s.GroupId) = (i.Name.Trim(), i.GroupId);
    }
}

public sealed record ScheduleActivityInput(int DailyScheduleId, string Title, string Description, TimeOnly StartTime, TimeOnly? EndTime, string Icon);
public sealed record ScheduleActivityDto(int Id, int DailyScheduleId, string Title, string Description, TimeOnly StartTime, TimeOnly? EndTime, string Icon, int SortOrder)
{
    public static ScheduleActivityDto From(ScheduleActivity a) =>
        new(a.Id, a.DailyScheduleId, a.Title, a.Description, a.StartTime, a.EndTime, a.Icon, a.SortOrder);
}

public sealed class ScheduleActivityValidator : AbstractValidator<ScheduleActivityInput>
{
    public ScheduleActivityValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Description).NotNull().MaximumLength(500);
        RuleFor(x => x.Icon).NotEmpty().MaximumLength(30);
        RuleFor(x => x.EndTime).GreaterThan(x => x.StartTime).When(x => x.EndTime is not null)
            .WithMessage("Ora de final trebuie să fie după ora de început.");
    }
}

public sealed class ScheduleActivityService(IAppDbContext db, ICurrentUser user, IClock clock, IValidator<ScheduleActivityInput> validator)
    : CrudService<ScheduleActivity, ScheduleActivityInput, ScheduleActivityDto>(db, user, clock, validator)
{
    protected override IQueryable<ScheduleActivity> Query() => Db.ScheduleActivities.Include(a => a.DailySchedule);
    protected override IQueryable<ScheduleActivity> Filter(IQueryable<ScheduleActivity> q, ListQuery f) =>
        f.ParentId is null ? q : q.Where(a => a.DailyScheduleId == f.ParentId);
    protected override IOrderedQueryable<ScheduleActivity> DefaultOrder(IQueryable<ScheduleActivity> q) =>
        q.OrderBy(a => a.SortOrder).ThenBy(a => a.StartTime);
    protected override ScheduleActivityDto Map(ScheduleActivity a) => ScheduleActivityDto.From(a);

    protected override async Task ApplyAsync(ScheduleActivityInput i, ScheduleActivity a, CancellationToken ct)
    {
        var schedule = await Db.DailySchedules.FindByIdAsync(i.DailyScheduleId, ct) ?? throw new ConflictException("Orarul nu există.");
        Guard(schedule);
        (a.DailyScheduleId, a.Title, a.Description) = (i.DailyScheduleId, i.Title.Trim(), i.Description);
        (a.StartTime, a.EndTime, a.Icon) = (i.StartTime, i.EndTime, i.Icon);
    }

    protected override Task GuardAsync(ScheduleActivity a, CancellationToken ct)
    {
        Guard(a.DailySchedule);
        return Task.CompletedTask;
    }

    private void Guard(DailySchedule s)
    {
        if (s.Status == ContentStatus.Published && !CurrentUser.Has(Permissions.Publish))
            throw new ForbiddenException("Orarul este publicat; doar un administrator îl poate modifica.");
    }

    /// <summary>A new activity is slotted in by start time; manual ordering is otherwise preserved.</summary>
    protected override async Task AfterCreateAsync(ScheduleActivity created, CancellationToken ct)
    {
        var others = await Db.ScheduleActivities.Where(a => a.DailyScheduleId == created.DailyScheduleId && a.Id != created.Id)
            .OrderBy(a => a.SortOrder).ThenBy(a => a.StartTime).ToListAsync(ct);
        var index = others.FindIndex(a => a.StartTime > created.StartTime);
        others.Insert(index < 0 ? others.Count : index, created);
        for (var n = 0; n < others.Count; n++) others[n].SortOrder = n + 1;
        await Db.SaveChangesAsync(ct);
    }

    public async Task ReorderAsync(int scheduleId, int[] ids, CancellationToken ct)
    {
        var schedule = await Db.DailySchedules.FindByIdAsync(scheduleId, ct) ?? throw new NotFoundException();
        Guard(schedule);
        var items = await Db.ScheduleActivities.Where(a => a.DailyScheduleId == scheduleId).ToListAsync(ct);
        if (items.Count != ids.Length || !items.Select(a => a.Id).ToHashSet().SetEquals(ids))
            throw new ConflictException("Lista de activități s-a schimbat. Reîncărcați pagina.");
        foreach (var a in items) a.SortOrder = Array.IndexOf(ids, a.Id) + 1;
        await Db.SaveChangesAsync(ct);
    }
}
