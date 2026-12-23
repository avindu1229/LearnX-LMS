using System.ComponentModel.DataAnnotations;

namespace LearnX.Api.Common.Web;

/// <summary>
/// One page of a long list. Every list endpoint that can grow returns this shape:
///     { "items": [...], "total": 57, "page": 1, "pageSize": 20 }
/// </summary>
public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Total, int Page, int PageSize);

/// <summary>
/// "?page=2&amp;pageSize=20" from the URL. Use it as a parameter: <c>[FromQuery] PageQuery paging</c>.
/// page starts at 1; pageSize is 1–100 (default 20). Bad values get a 400 automatically.
/// In SQL: <c>LIMIT @Limit OFFSET @Offset</c> with <c>new { paging.Limit, paging.Offset }</c>.
/// </summary>
public sealed class PageQuery
{
    /// <summary>How many items one page has when the caller does not ask for a number.</summary>
    public const int DefaultPageSize = 20;

    /// <summary>The most items one page may have.</summary>
    public const int MaxPageSize = 100;

    [Range(1, int.MaxValue, ErrorMessage = "page must be 1 or more.")]
    public int Page { get; init; } = 1;

    [Range(1, MaxPageSize, ErrorMessage = "pageSize must be between 1 and 100.")]
    public int PageSize { get; init; } = DefaultPageSize;

    public int Limit => PageSize;
    public int Offset => (Page - 1) * PageSize;

    public PagedResult<T> ToResult<T>(IReadOnlyList<T> items, int total) => new(items, total, Page, PageSize);
}
