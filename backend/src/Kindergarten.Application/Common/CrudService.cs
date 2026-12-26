using System.Linq.Expressions;
using FluentValidation;
using Kindergarten.Application.Abstractions;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Common;

public interface IPublishableInput
{
    ContentStatus Status { get; }
    DateTime? PublishedAt { get; }
}

public abstract class CrudService<TEntity, TInput, TDto>(
    IAppDbContext db, ICurrentUser user, IClock clock, IValidator<TInput> validator)
    where TEntity : Entity, new()
{
    protected IAppDbContext Db => db;
    protected ICurrentUser CurrentUser => user;
    protected IClock Clock => clock;

    protected virtual IQueryable<TEntity> Query() => db.Set<TEntity>();
    protected virtual IQueryable<TEntity> Search(IQueryable<TEntity> query, string term) => query;
    protected virtual IQueryable<TEntity> Filter(IQueryable<TEntity> query, ListQuery q) => query;
    protected virtual IOrderedQueryable<TEntity> DefaultOrder(IQueryable<TEntity> query) => query.OrderByDescending(e => e.Id);
    protected virtual Dictionary<string, Expression<Func<TEntity, object?>>> Sorts { get; } = [];
    protected abstract TDto Map(TEntity entity);
    protected abstract Task ApplyAsync(TInput input, TEntity entity, CancellationToken ct);
    /// <summary>Extra permission checks before an existing entity is changed or removed.</summary>
    protected virtual Task GuardAsync(TEntity entity, CancellationToken ct) => Task.CompletedTask;
    protected virtual Task AfterCreateAsync(TEntity entity, CancellationToken ct) => Task.CompletedTask;
    protected virtual Task BeforeDeleteAsync(TEntity entity, CancellationToken ct) => Task.CompletedTask;

    public Task<PagedResult<TDto>> ListAsync(ListQuery q, CancellationToken ct)
    {
        var query = Filter(Query().AsNoTracking(), q);
        if (!string.IsNullOrWhiteSpace(q.Search)) query = Search(query, q.Search.Trim());
        if (Enum.TryParse<ContentStatus>(q.Status, true, out var status) && typeof(PublishableEntity).IsAssignableFrom(typeof(TEntity)))
            query = query.Where(e => EF.Property<ContentStatus>(e, nameof(PublishableEntity.Status)) == status);

        var ordered = DefaultOrder(query);
        var key = q.Sort?.TrimStart('-').ToLowerInvariant();
        if (key is not null && Sorts.TryGetValue(key, out var selector))
            ordered = q.Sort!.StartsWith('-') ? query.OrderByDescending(selector) : query.OrderBy(selector);

        return ordered.ThenBy(e => e.Id).AsSplitQuery().ToPageAsync(q, Map, ct);
    }

    public async Task<TDto> GetAsync(int id, CancellationToken ct) => Map(await FindAsync(id, ct));

    public async Task<TDto> CreateAsync(TInput input, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(input, ct);
        var entity = new TEntity();
        ApplyStatus(input, entity);
        await ApplyAsync(input, entity, ct);
        db.Set<TEntity>().Add(entity);
        await db.SaveChangesAsync(ct);
        await AfterCreateAsync(entity, ct);
        return await GetAsync(entity.Id, ct);
    }

    public async Task<TDto> UpdateAsync(int id, TInput input, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(input, ct);
        var entity = await FindAsync(id, ct);
        await GuardAsync(entity, ct);
        ApplyStatus(input, entity);
        await ApplyAsync(input, entity, ct);
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        var entity = await FindAsync(id, ct);
        await GuardAsync(entity, ct);
        await BeforeDeleteAsync(entity, ct);
        db.Set<TEntity>().Remove(entity);
        await db.SaveChangesAsync(ct);
    }

    protected async Task<TEntity> FindAsync(int id, CancellationToken ct) =>
        await Query().AsSplitQuery().FirstOrDefaultAsync(e => e.Id == id, ct) ?? throw new NotFoundException();

    private void ApplyStatus(TInput input, TEntity entity)
    {
        if (input is not IPublishableInput p || entity is not PublishableEntity e) return;
        // Publishing, and touching anything already published, both need the publish permission.
        if ((p.Status == ContentStatus.Published || e.Status == ContentStatus.Published) && !user.Has(Permissions.Publish))
            throw new ForbiddenException("Publicarea sau modificarea conținutului publicat necesită aprobarea unui administrator.");
        e.SetStatus(p.Status, clock.UtcNow, p.PublishedAt?.ToUniversalTime());
    }

    protected async Task<string> UniqueSlugAsync<T>(string? requested, string fallback, int id, CancellationToken ct)
        where T : class, ISluggable
    {
        var root = Slug.From(string.IsNullOrWhiteSpace(requested) ? fallback : requested);
        var slug = root;
        for (var n = 2; await db.Set<T>().AnyAsync(x => x.Slug == slug && x.Id != id, ct); n++) slug = $"{root}-{n}";
        return slug;
    }

    protected async Task<int?> ImageIdAsync(int? mediaId, CancellationToken ct)
    {
        if (mediaId is null) return null;
        var ok = await db.MediaAssets.AnyAsync(m => m.Id == mediaId && m.Kind == MediaKind.Image, ct);
        return ok ? mediaId : throw new ConflictException("Imaginea selectată nu există.");
    }
}
