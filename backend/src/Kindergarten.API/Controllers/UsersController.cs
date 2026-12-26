using System.Security.Claims;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Rules;
using Kindergarten.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.API.Controllers;

public sealed record UserInput(string Email, string DisplayName, string Role, string[] Permissions, bool IsActive, string? Password);
public sealed record UserDto(string Id, string Email, string DisplayName, string Role, string[] Permissions, bool IsActive);

[ApiController, Route("api/v1/admin/users"), Authorize(Policy = Permissions.Users)]
public sealed class UsersController(UserManager<ApplicationUser> users, AppDbContext db) : ControllerBase
{
    private async Task<UserDto> Map(ApplicationUser u) => new(u.Id, u.Email!, u.DisplayName,
        (await users.GetRolesAsync(u)).FirstOrDefault() ?? "",
        (await users.GetClaimsAsync(u)).Where(c => c.Type == Permissions.ClaimType).Select(c => c.Value).ToArray(), u.IsActive);

    [HttpGet]
    public async Task<List<UserDto>> List()
    {
        var result = new List<UserDto>();
        foreach (var u in await users.Users.OrderBy(u => u.DisplayName).Take(200).ToListAsync()) result.Add(await Map(u));
        return result;
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(UserInput input)
    {
        if (!Validate(input, requirePassword: true)) return ValidationProblem(ModelState);
        var user = new ApplicationUser
        {
            UserName = input.Email, Email = input.Email, DisplayName = input.DisplayName.Trim(),
            IsActive = input.IsActive, EmailConfirmed = true, CreatedAt = DateTime.UtcNow,
        };
        if (!Check(await users.CreateAsync(user, input.Password!))) return ValidationProblem(ModelState);
        await SetAccessAsync(user, input);
        await LogAsync("create", user.Id, input.Role);
        return await Map(user);
    }

    [HttpPut("{id}")]
    public async Task<ActionResult<UserDto>> Update(string id, UserInput input)
    {
        if (!Validate(input, requirePassword: false)) return ValidationProblem(ModelState);
        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();
        if ((input.Role != Roles.SuperAdmin || !input.IsActive) && await IsLastSuperAdminAsync(user))
            return Problem("Trebuie să rămână cel puțin un SuperAdmin activ.", statusCode: 409);

        (user.Email, user.UserName, user.DisplayName, user.IsActive) = (input.Email, input.Email, input.DisplayName.Trim(), input.IsActive);
        if (!Check(await users.UpdateAsync(user))) return ValidationProblem(ModelState);
        if (!string.IsNullOrEmpty(input.Password))
        {
            var token = await users.GeneratePasswordResetTokenAsync(user);
            if (!Check(await users.ResetPasswordAsync(user, token, input.Password))) return ValidationProblem(ModelState);
            await users.SetLockoutEndDateAsync(user, null);
        }
        await SetAccessAsync(user, input);
        // Existing sessions are re-validated against the new roles.
        await users.UpdateSecurityStampAsync(user);
        await LogAsync("update", user.Id, input.Role);
        return await Map(user);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        var user = await users.FindByIdAsync(id);
        if (user is null) return NotFound();
        if (user.Id == users.GetUserId(User)) return Problem("Nu vă puteți șterge propriul cont.", statusCode: 409);
        if (await IsLastSuperAdminAsync(user)) return Problem("Trebuie să rămână cel puțin un SuperAdmin activ.", statusCode: 409);
        await users.DeleteAsync(user);
        await LogAsync("delete", id, null);
        return NoContent();
    }

    private async Task<bool> IsLastSuperAdminAsync(ApplicationUser user)
    {
        var admins = await users.GetUsersInRoleAsync(Roles.SuperAdmin);
        return admins.Any(a => a.Id == user.Id) && !admins.Any(a => a.Id != user.Id && a.IsActive);
    }

    private async Task SetAccessAsync(ApplicationUser user, UserInput input)
    {
        await users.RemoveFromRolesAsync(user, await users.GetRolesAsync(user));
        await users.AddToRoleAsync(user, input.Role);
        var old = (await users.GetClaimsAsync(user)).Where(c => c.Type == Permissions.ClaimType).ToList();
        await users.RemoveClaimsAsync(user, old);
        if (input.Role == Roles.Editor)
            await users.AddClaimsAsync(user, input.Permissions.Intersect(Permissions.EditorGrantable)
                .Select(p => new Claim(Permissions.ClaimType, p)));
    }

    private bool Validate(UserInput input, bool requirePassword)
    {
        if (!System.Net.Mail.MailAddress.TryCreate(input.Email, out _)) ModelState.AddModelError("email", "Email invalid.");
        if (string.IsNullOrWhiteSpace(input.DisplayName) || input.DisplayName.Length > 100) ModelState.AddModelError("displayName", "Numele este obligatoriu.");
        if (!Roles.All.Contains(input.Role)) ModelState.AddModelError("role", "Rol invalid.");
        if (input.Permissions is null) ModelState.AddModelError("permissions", "Permisiuni lipsă.");
        if (requirePassword && string.IsNullOrEmpty(input.Password)) ModelState.AddModelError("password", "Parola este obligatorie.");
        return ModelState.IsValid;
    }

    private bool Check(IdentityResult result)
    {
        foreach (var e in result.Errors) ModelState.AddModelError(e.Code.Contains("Password") ? "password" : "email", e.Description);
        return result.Succeeded;
    }

    private async Task LogAsync(string action, string id, string? details)
    {
        db.AuditLogs.Add(new AuditLog
        {
            Timestamp = DateTime.UtcNow, UserId = users.GetUserId(User), UserName = User.Identity?.Name,
            Action = action, EntityType = nameof(ApplicationUser), EntityId = id, Details = details,
        });
        await db.SaveChangesAsync();
    }
}
