using FluentValidation;
using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Media;
using Kindergarten.Application.Modules;
using Kindergarten.Application.Public;
using Microsoft.Extensions.DependencyInjection;

namespace Kindergarten.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddSingleton<IClock, SystemClock>();
        var types = typeof(DependencyInjection).Assembly.GetTypes().Where(t => t is { IsClass: true, IsAbstract: false });
        foreach (var type in types)
        {
            foreach (var i in type.GetInterfaces().Where(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IValidator<>)))
                services.AddScoped(i, type);
            if (type.Name.EndsWith("Service", StringComparison.Ordinal)) services.AddScoped(type);
        }
        return services;
    }
}
