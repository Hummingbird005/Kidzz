using System.Text.Json;
using FluentValidation;
using Kindergarten.Application.Common;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.API.Infrastructure;

public sealed class ExceptionHandler(ILogger<ExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        ProblemDetails problem = exception switch
        {
            ValidationException v => new ValidationProblemDetails(v.Errors
                .GroupBy(e => JsonNamingPolicy.CamelCase.ConvertName(e.PropertyName))
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray()))
            { Status = 400, Title = "Datele introduse nu sunt valide." },
            NotFoundException => new() { Status = 404, Title = exception.Message },
            ForbiddenException => new() { Status = 403, Title = exception.Message },
            ConflictException => new() { Status = 409, Title = exception.Message },
            DbUpdateException => new() { Status = 409, Title = "Modificarea intră în conflict cu datele existente." },
            BadHttpRequestException bad => new() { Status = bad.StatusCode, Title = "Cerere invalidă." },
            _ => new() { Status = 500, Title = "A apărut o eroare neașteptată." },
        };
        if (problem.Status >= 500 || exception is DbUpdateException)
            logger.LogError(exception, "Request {Method} {Path} failed", context.Request.Method, context.Request.Path);
        context.Response.StatusCode = problem.Status!.Value;
        await context.Response.WriteAsJsonAsync(problem, problem.GetType(), options: null, contentType: "application/problem+json", ct);
        return true;
    }
}
