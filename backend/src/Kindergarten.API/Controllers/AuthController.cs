using System.Security.Claims;
using Kindergarten.API.Infrastructure;
using Kindergarten.Domain.Entities;
using Kindergarten.Infrastructure.Persistence;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Kindergarten.API.Controllers;

public sealed record LoginRequest(string Email, string Password, bool RememberMe);
public sealed record ChangePasswordRequest(string CurrentPassword, string NewPassword);
public sealed record MeResponse(string Id, string Email, string DisplayName, string[] Roles, IReadOnlyList<string> Permissions);

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController(SignInManager<ApplicationUser> signIn, UserManager<ApplicationUser> users, AppDbContext db) : ControllerBase
{
    [HttpGet("csrf")]
    public IActionResult Csrf([FromServices] IAntiforgery antiforgery) =>
        Ok(new { token = antiforgery.GetAndStoreTokens(HttpContext).RequestToken });

    [HttpPost("login"), EnableRateLimiting("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var user = await users.FindByEmailAsync(request.Email ?? "");
        var ok = user is { IsActive: true } &&
            (await signIn.PasswordSignInAsync(user, request.Password ?? "", request.RememberMe, lockoutOnFailure: true)).Succeeded;
        db.AuditLogs.Add(new AuditLog
        {
            Timestamp = DateTime.UtcNow, UserId = user?.Id, UserName = user?.UserName,
            Action = ok ? "login" : "login-failed", EntityType = nameof(ApplicationUser), EntityId = user?.Id,
        });
        await db.SaveChangesAsync();
        // One message for every failure, so accounts cannot be enumerated.
        return ok ? NoContent() : Problem("Email sau parolă incorecte, sau contul este blocat temporar.", statusCode: 401, title: "login");
    }

    [HttpPost("logout"), Authorize]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return NoContent();
    }

    [HttpGet("me"), Authorize]
    public async Task<ActionResult<MeResponse>> Me()
    {
        var user = await users.GetUserAsync(User);
        if (user is null) return Unauthorized();
        return new MeResponse(user.Id, user.Email!, user.DisplayName,
            User.FindAll(ClaimTypes.Role).Select(c => c.Value).ToArray(), User.Permissions_());
    }

    [HttpPost("password"), Authorize]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request)
    {
        var user = await users.GetUserAsync(User);
        if (user is null) return Unauthorized();
        var result = await users.ChangePasswordAsync(user, request.CurrentPassword ?? "", request.NewPassword ?? "");
        if (!result.Succeeded)
        {
            foreach (var e in result.Errors) ModelState.AddModelError("newPassword", e.Description);
            return ValidationProblem(ModelState);
        }
        await signIn.RefreshSignInAsync(user);
        return NoContent();
    }
}
