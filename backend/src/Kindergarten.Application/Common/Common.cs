using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Common;

public sealed class NotFoundException(string message = "Elementul nu a fost găsit.") : Exception(message);
public sealed class ConflictException(string message) : Exception(message);
public sealed class ForbiddenException(string message = "Nu aveți permisiunea pentru această operațiune.") : Exception(message);

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize)
{
    public int TotalPages => (int)Math.Ceiling(Total / (double)PageSize);
}

public sealed class ListQuery
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string? Search { get; set; }
    /// <summary>Field name, prefixed with "-" for descending order.</summary>
    public string? Sort { get; set; }
    public int? GroupId { get; set; }
    public int? ParentId { get; set; }
    public string? Category { get; set; }
    public string? Status { get; set; }

    public int SafePage => Math.Clamp(Page, 1, 100_000);
    public int SafePageSize => Math.Clamp(PageSize, 1, 100);
}

public static class QueryExtensions
{
    public static async Task<PagedResult<TOut>> ToPageAsync<T, TOut>(
        this IQueryable<T> query, ListQuery q, Func<T, TOut> map, CancellationToken ct)
    {
        var total = await query.CountAsync(ct);
        var items = await query.Skip((q.SafePage - 1) * q.SafePageSize).Take(q.SafePageSize).ToListAsync(ct);
        return new(items.Select(map).ToList(), total, q.SafePage, q.SafePageSize);
    }
}

public static class EntityQueryExtensions
{
    public static Task<T?> FindByIdAsync<T>(this IQueryable<T> query, int id, CancellationToken ct)
        where T : Kindergarten.Domain.Entities.Entity => query.FirstOrDefaultAsync(e => e.Id == id, ct);
}
