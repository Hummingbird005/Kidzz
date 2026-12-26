using System.Security.Claims;
using Kindergarten.Application.Abstractions;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Rules;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace Kindergarten.API.Infrastructure;

public static class PrincipalExtensions
{
    public static IReadOnlyList<string> Permissions_(this ClaimsPrincipal p) => Permissions.For(
        p.FindAll(ClaimTypes.Role).Select(c => c.Value), p.FindAll(Permissions.ClaimType).Select(c => c.Value));
}

public sealed class CurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private ClaimsPrincipal? User => accessor.HttpContext?.User;
    public string? UserId => User?.FindFirstValue(ClaimTypes.NameIdentifier);
    public string? UserName => User?.Identity?.Name;
    public string DisplayName => User?.FindFirstValue("display_name") ?? UserName ?? "";
    public bool IsStaff => User?.Identity?.IsAuthenticated == true && Roles.All.Any(User.IsInRole);
    public bool Has(string permission) => User?.Permissions_().Contains(permission) == true;
}

public sealed class ClaimsFactory(UserManager<ApplicationUser> users, RoleManager<IdentityRole> roles, IOptions<IdentityOptions> options)
    : UserClaimsPrincipalFactory<ApplicationUser, IdentityRole>(users, roles, options)
{
    protected override async Task<ClaimsIdentity> GenerateClaimsAsync(ApplicationUser user)
    {
        var identity = await base.GenerateClaimsAsync(user);
        identity.AddClaim(new("display_name", user.DisplayName));
        return identity;
    }
}

/// <summary>Requires the antiforgery header on every state-changing cookie-authenticated request.</summary>
public sealed class CsrfMiddleware(RequestDelegate next, IAntiforgery antiforgery)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var path = context.Request.Path;
        var unsafeMethod = !(HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method) || HttpMethods.IsOptions(context.Request.Method));
        if (unsafeMethod && (path.StartsWithSegments("/api/v1/admin") || path.StartsWithSegments("/api/v1/auth")) &&
            !await antiforgery.IsRequestValidAsync(context))
        {
            await Results.Problem("Token CSRF lipsă sau invalid. Reîncărcați pagina.", statusCode: 400, title: "csrf").ExecuteAsync(context);
            return;
        }
        await next(context);
    }
}

public static class SecurityHeaders
{
    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) => app.Use((context, next) =>
    {
        var h = context.Response.Headers;
        h.XContentTypeOptions = "nosniff";
        h.XFrameOptions = "SAMEORIGIN";
        h["Referrer-Policy"] = "strict-origin-when-cross-origin";
        if (context.Request.Path.StartsWithSegments("/api")) h.CacheControl = "no-store";
        return next(context);
    });
}
