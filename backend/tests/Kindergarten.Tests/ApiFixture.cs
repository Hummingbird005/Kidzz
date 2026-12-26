using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Kindergarten.Infrastructure.Persistence;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SkiaSharp;

namespace Kindergarten.Tests;

/// <summary>
/// Real API against a real SQL Server. Set KG_TEST_SQL to a connection string without a database name,
/// e.g. "Server=localhost,1433;User Id=sa;Password=...;TrustServerCertificate=True".
/// A throw-away database is created for the run and dropped afterwards.
/// </summary>
public sealed class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string Password = "Parola-de-Test-123!"; // throw-away accounts in a throw-away database
    public const string SuperEmail = "super@test.local";
    private readonly string _database = $"KgTest_{Guid.NewGuid():N}";
    private readonly string _storage = Path.Combine(Path.GetTempPath(), $"kg-test-{Guid.NewGuid():N}");

    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        var sql = Environment.GetEnvironmentVariable("KG_TEST_SQL")
                  ?? throw new InvalidOperationException("Set KG_TEST_SQL to run integration tests.");
        builder.UseEnvironment("Development");
        builder.UseSetting("ConnectionStrings:Default", $"{sql};Database={_database}");
        builder.UseSetting("Storage:Root", _storage);
        builder.UseSetting("RateLimits:login", "1000");
        builder.UseSetting("RateLimits:contact", "3");
        builder.UseSetting("Serilog:MinimumLevel:Default", "Warning");
    }

    public async Task InitializeAsync()
    {
        using var scope = Services.CreateScope();
        await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
        var error = await scope.ServiceProvider.GetRequiredService<Seeder>().CreateSuperAdminAsync(SuperEmail, Password, "Super");
        Assert.Null(error);
    }

    async Task IAsyncLifetime.DisposeAsync()
    {
        using (var scope = Services.CreateScope())
            await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.EnsureDeletedAsync();
        if (Directory.Exists(_storage)) Directory.Delete(_storage, true);
    }

    public async Task<HttpClient> SignInAsync(string email)
    {
        var client = CreateClient();
        await RefreshCsrfAsync(client);
        var login = await client.PostAsJsonAsync("/api/v1/auth/login", new { email, password = Password, rememberMe = false });
        Assert.Equal(HttpStatusCode.NoContent, login.StatusCode);
        await RefreshCsrfAsync(client);
        return client;
    }

    public static async Task RefreshCsrfAsync(HttpClient client)
    {
        var token = (await client.GetFromJsonAsync<JsonElement>("/api/v1/auth/csrf")).GetProperty("token").GetString();
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        client.DefaultRequestHeaders.Add("X-CSRF-TOKEN", token);
    }

    public static async Task<JsonElement> ReadAsync(HttpResponseMessage response)
    {
        var body = await response.Content.ReadAsStringAsync();
        Assert.True(response.IsSuccessStatusCode, $"{(int)response.StatusCode} {body}");
        return JsonSerializer.Deserialize<JsonElement>(body);
    }

    public static byte[] Png()
    {
        using var bitmap = new SKBitmap(900, 600);
        using (var canvas = new SKCanvas(bitmap)) canvas.Clear(SKColors.MediumAquamarine);
        using var data = bitmap.Encode(SKEncodedImageFormat.Png, 90);
        return data.ToArray();
    }

    public static MultipartFormDataContent Upload(byte[] bytes, string name, string mime, bool containsChildren = true)
    {
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue(mime);
        return new MultipartFormDataContent { { file, "files", name }, { new StringContent(containsChildren.ToString()), "containsChildren" } };
    }
}
