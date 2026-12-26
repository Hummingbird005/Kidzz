using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using static Kindergarten.Tests.ApiFixture;

namespace Kindergarten.Tests;

public class ApiTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static object Group(string name, string status = "Published") => new
    {
        name, shortDescription = "Scurt", description = "Lung", educationalInfo = "", ageFromYears = 3, ageToYears = 4,
        mascot = "Bee", sortOrder = 1, educatorIds = Array.Empty<int>(), assistantIds = Array.Empty<int>(), status,
    };

    private async Task<HttpClient> UserAsync(HttpClient super, string role, params string[] permissions)
    {
        var email = $"{Guid.NewGuid():N}@test.local";
        await ReadAsync(await super.PostAsJsonAsync("/api/v1/admin/users",
            new { email, displayName = role, role, permissions, isActive = true, password = Password }));
        return await api.SignInAsync(email);
    }

    [Theory]
    [InlineData("/api/v1/admin/groups")]
    [InlineData("/api/v1/admin/media")]
    [InlineData("/api/v1/admin/users")]
    [InlineData("/api/v1/admin/dashboard")]
    public async Task AdminEndpointsRejectAnonymous(string url) =>
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync(url)).StatusCode);

    [Fact]
    public async Task WrongPasswordIsRejected()
    {
        var client = api.CreateClient();
        await RefreshCsrfAsync(client);
        var response = await client.PostAsJsonAsync("/api/v1/auth/login", new { email = SuperEmail, password = "gresita", rememberMe = false });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task WritesWithoutCsrfTokenAreRejected()
    {
        var client = await api.SignInAsync(SuperEmail);
        client.DefaultRequestHeaders.Remove("X-CSRF-TOKEN");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/v1/admin/groups", Group("Fără token"))).StatusCode);
    }

    [Fact]
    public async Task GroupCrudAndPublicVisibility()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var anonymous = api.CreateClient();

        var created = await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/groups", Group("Grupa Testului", "Draft")));
        var id = created.GetProperty("id").GetInt32();
        Assert.Equal("grupa-testului", created.GetProperty("slug").GetString());
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync("/api/v1/groups/grupa-testului")).StatusCode);

        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/groups/{id}", Group("Grupa Testului")));
        Assert.Equal(HttpStatusCode.OK, (await anonymous.GetAsync("/api/v1/groups/grupa-testului")).StatusCode);

        var list = await admin.GetFromJsonAsync<JsonElement>("/api/v1/admin/groups?search=Testului&sort=-name");
        Assert.Equal(1, list.GetProperty("total").GetInt32());

        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/v1/admin/groups/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync($"/api/v1/admin/groups/{id}")).StatusCode);
    }

    [Fact]
    public async Task ValidationErrorsNameTheField()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var response = await admin.PostAsJsonAsync("/api/v1/admin/groups", Group(""));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(problem.GetProperty("errors").TryGetProperty("name", out _));
    }

    [Fact]
    public async Task EditorIsLimitedToGrantedModulesAndCannotPublish()
    {
        var editor = await UserAsync(await api.SignInAsync(SuperEmail), "Editor", "groups");

        Assert.Equal(HttpStatusCode.Forbidden, (await editor.GetAsync("/api/v1/admin/announcements")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await editor.GetAsync("/api/v1/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await editor.PostAsJsonAsync("/api/v1/admin/groups", Group("Publicată direct"))).StatusCode);

        var draft = await ReadAsync(await editor.PostAsJsonAsync("/api/v1/admin/groups", Group("Ciornă editor", "Draft")));
        Assert.Equal(HttpStatusCode.Forbidden, (await editor.DeleteAsync($"/api/v1/admin/groups/{draft.GetProperty("id")}")).StatusCode);
    }

    [Fact]
    public async Task EditorCannotChangeContentThatIsAlreadyPublic()
    {
        var super = await api.SignInAsync(SuperEmail);
        var editor = await UserAsync(super, "Editor", "groups", "curriculum");

        var person = new { fullName = "Persoană Test", title = "Educatoare", bio = "" };
        var personId = (await ReadAsync(await super.PostAsJsonAsync("/api/v1/admin/educators", person))).GetProperty("id").GetInt32();
        await ReadAsync(await super.PostAsJsonAsync("/api/v1/admin/groups", new
        {
            name = "Grupa cu educatoare", shortDescription = "", description = "", educationalInfo = "", ageFromYears = 3, ageToYears = 4,
            mascot = "Bear", sortOrder = 9, educatorIds = new[] { personId }, assistantIds = Array.Empty<int>(), status = "Published",
        }));
        Assert.Equal(HttpStatusCode.Forbidden, (await editor.PutAsJsonAsync($"/api/v1/admin/educators/{personId}", person)).StatusCode);

        var category = new { name = $"Categorie {Guid.NewGuid():N}", description = "", icon = "book", color = "mint", sortOrder = 50 };
        var categoryId = (await ReadAsync(await super.PostAsJsonAsync("/api/v1/admin/categories", category))).GetProperty("id").GetInt32();
        Assert.Equal(HttpStatusCode.Forbidden, (await editor.PutAsJsonAsync($"/api/v1/admin/categories/{categoryId}", category)).StatusCode);
    }

    [Theory]
    [InlineData("clip.mp4", "video/mp4")]
    public async Task LargeVideoCanBeUploadedAndStreamedInRanges(string name, string mime)
    {
        var admin = await api.SignInAsync(SuperEmail);
        // Valid signature followed by 40 MB of padding: above Kestrel's 30 MB default.
        var bytes = new byte[40 * 1024 * 1024];
        "ftypisom"u8.CopyTo(bytes.AsSpan(4));
        var media = (await ReadAsync(await admin.PostAsync("/api/v1/admin/media", Upload(bytes, name, mime))))[0];
        var request = new HttpRequestMessage(HttpMethod.Get, media.GetProperty("url").GetString());
        request.Headers.Range = new(0, 99);
        var part = await admin.SendAsync(request);
        Assert.Equal(HttpStatusCode.PartialContent, part.StatusCode);
        Assert.Equal(100, (await part.Content.ReadAsByteArrayAsync()).Length);
    }

    [Fact]
    public async Task AdminCannotManageUsers()
    {
        var admin = await UserAsync(await api.SignInAsync(SuperEmail), "Admin");
        Assert.Equal(HttpStatusCode.Forbidden, (await admin.GetAsync("/api/v1/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await admin.GetAsync("/api/v1/admin/groups")).StatusCode);
    }

    [Theory]
    [InlineData("virus.png", "image/png")]
    [InlineData("pagina.html", "text/html")]
    [InlineData("desen.svg", "image/svg+xml")]
    public async Task UploadRejectsDisallowedContent(string name, string mime)
    {
        var admin = await api.SignInAsync(SuperEmail);
        var response = await admin.PostAsync("/api/v1/admin/media", Upload("<script>alert(1)</script>"u8.ToArray(), name, mime));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task AlbumBelongsToAnEventAndOutlivesIt()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var anonymous = api.CreateClient();
        object EventBody(string status) => new { title = "Serbarea de iarnă", description = "", startsAt = DateTime.UtcNow.AddDays(-3), location = "Sala mare", status };
        var eventId = (await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/events", EventBody("Published")))).GetProperty("id").GetInt32();
        object Album(int? forEvent) => new { title = "Poze de la serbare", description = "", category = "", visibility = "Public", eventId = forEvent, status = "Published" };
        Assert.Equal(HttpStatusCode.Conflict, (await admin.PostAsJsonAsync("/api/v1/admin/galleries", Album(999_999))).StatusCode);
        var album = await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/galleries", Album(eventId)));
        Assert.Equal("Serbarea de iarnă", album.GetProperty("eventTitle").GetString());
        var galleryId = album.GetProperty("id").GetInt32();
        var slug = album.GetProperty("slug").GetString();

        var media = (await ReadAsync(await admin.PostAsync("/api/v1/admin/media", Upload(Png(), "decor.png", "image/png"))))[0].GetProperty("id").GetInt32();
        (await admin.PostAsJsonAsync($"/api/v1/admin/galleries/{galleryId}/media", new[] { media })).EnsureSuccessStatusCode();

        async Task<JsonElement> Card() => (await anonymous.GetFromJsonAsync<JsonElement>($"/api/v1/galleries/{slug}")).GetProperty("gallery");
        async Task<int> AlbumsOnEvent() => (await anonymous.GetFromJsonAsync<JsonElement>("/api/v1/events")).EnumerateArray()
            .Single(e => e.GetProperty("id").GetInt32() == eventId).GetProperty("albums").GetArrayLength();

        // An unapproved photo shows up neither in the mosaic nor on the event.
        Assert.Equal(0, (await Card()).GetProperty("preview").GetArrayLength());
        Assert.Equal(0, await AlbumsOnEvent());
        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/media/{media}", new { title = "Decor", altText = "", containsChildren = false, consentIds = Array.Empty<int>() }));
        await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/media/approval", new { ids = new[] { media }, status = "Approved" }));
        Assert.Equal(1, (await Card()).GetProperty("preview").GetArrayLength());
        Assert.Equal(1, await AlbumsOnEvent());
        Assert.Equal("Sala mare", (await Card()).GetProperty("event").GetProperty("location").GetString());

        // A draft event is not revealed through its album.
        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/events/{eventId}", EventBody("Draft")));
        Assert.Equal(JsonValueKind.Null, (await Card()).GetProperty("event").ValueKind);

        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/v1/admin/events/{eventId}")).StatusCode);
        Assert.Equal(1, (await Card()).GetProperty("imageCount").GetInt32());
    }

    [Fact]
    public async Task PhotoIsPublicOnlyWithApprovalConsentAndPublishedGallery()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var anonymous = api.CreateClient();

        var media = (await ReadAsync(await admin.PostAsync("/api/v1/admin/media", Upload(Png(), "poza.png", "image/png"))))[0];
        var mediaId = media.GetProperty("id").GetInt32();
        var url = media.GetProperty("url").GetString()!;

        object GalleryBody(string visibility) => new
        {
            title = "Galeria de test", description = "", category = "Test", visibility, status = "Published",
        };
        var gallery = await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/galleries", GalleryBody("Public")));
        var galleryId = gallery.GetProperty("id").GetInt32();
        var slug = gallery.GetProperty("slug").GetString();
        (await admin.PostAsJsonAsync($"/api/v1/admin/galleries/{galleryId}/media", new[] { mediaId })).EnsureSuccessStatusCode();

        async Task<int> PublicCount() =>
            (await anonymous.GetFromJsonAsync<JsonElement>($"/api/v1/galleries/{slug}")).GetProperty("images").GetArrayLength();

        // Not approved: hidden from the public, visible to staff.
        Assert.Equal(0, await PublicCount());
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await admin.GetAsync(url)).StatusCode);

        // Approved, but children without consent.
        await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/media/approval", new { ids = new[] { mediaId }, status = "Approved" }));
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync(url)).StatusCode);

        var consentBody = new
        {
            childReference = "C-001", guardianName = "Părinte Test", scope = "PublicWebsite",
            grantedOn = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-1), revoked = false,
        };
        var consentId = (await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/consents", consentBody))).GetProperty("id").GetInt32();
        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/media/{mediaId}",
            new { title = "Poza", altText = "Atelier", containsChildren = true, consentIds = new[] { consentId } }));

        var served = await anonymous.GetAsync($"{url.Split('?')[0]}?size=thumb");
        Assert.Equal(HttpStatusCode.OK, served.StatusCode);
        Assert.Equal("image/webp", served.Content.Headers.ContentType!.MediaType);
        Assert.Equal(1, await PublicCount());
        Assert.DoesNotContain("poza", served.Content.Headers.ContentDisposition!.ToString());

        // Revoking the consent takes effect immediately.
        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/consents/{consentId}", consentBody with { revoked = true }));
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync(url)).StatusCode);
        Assert.Equal(0, await PublicCount());

        // Restoring it, then making the gallery private hides the photo again.
        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/consents/{consentId}", consentBody));
        Assert.Equal(HttpStatusCode.OK, (await anonymous.GetAsync(url)).StatusCode);
        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/galleries/{galleryId}", GalleryBody("Restricted")));
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync($"/api/v1/galleries/{slug}")).StatusCode);

        var editor = await UserAsync(admin, "Editor", "galleries", "media");
        Assert.Equal(HttpStatusCode.NotFound, (await editor.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await editor.GetAsync($"/api/v1/admin/galleries/{galleryId}")).StatusCode);

        // Erasure removes the record and every reference.
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync($"/api/v1/admin/media/{mediaId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await admin.GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task EditorCannotDeclareThatAPhotoShowsNoChildren()
    {
        var editor = await UserAsync(await api.SignInAsync(SuperEmail), "Editor", "media");
        var media = (await ReadAsync(await editor.PostAsync("/api/v1/admin/media", Upload(Png(), "p.png", "image/png", containsChildren: false))))[0];
        Assert.True(media.GetProperty("containsChildren").GetBoolean());
        var approval = await editor.PostAsJsonAsync("/api/v1/admin/media/approval", new { ids = new[] { media.GetProperty("id").GetInt32() }, status = "Approved" });
        Assert.Equal(HttpStatusCode.Forbidden, approval.StatusCode);
    }

    [Fact]
    public async Task AnnouncementIsSanitizedScheduledAndExpired()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var anonymous = api.CreateClient();
        object Body(string title, DateTime publishedAt, DateTime? expiresAt) => new
        {
            title, summary = "Rezumat", contentHtml = "<p>Text</p><script>alert(1)</script>", isImportant = false,
            status = "Published", publishedAt, expiresAt,
        };
        await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/announcements", Body("Viitor", DateTime.UtcNow.AddDays(2), null)));
        await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/announcements", Body("Expirat", DateTime.UtcNow.AddDays(-5), DateTime.UtcNow.AddDays(-1))));
        var live = await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/announcements", Body("Activ", DateTime.UtcNow.AddMinutes(-1), null)));

        Assert.DoesNotContain("script", live.GetProperty("contentHtml").GetString());
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync("/api/v1/announcements/viitor")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await anonymous.GetAsync("/api/v1/announcements/expirat")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await anonymous.GetAsync("/api/v1/announcements/activ")).StatusCode);
    }

    [Fact]
    public async Task ScheduleActivitiesAreOrderedAndReorderable()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var schedule = await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/schedules", new { name = "General", status = "Published" }));
        var id = schedule.GetProperty("id").GetInt32();
        Assert.Equal(HttpStatusCode.Conflict, (await admin.PostAsJsonAsync("/api/v1/admin/schedules", new { name = "Al doilea", status = "Draft" })).StatusCode);

        async Task<int> Add(string title, string start) => (await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/schedule-activities",
            new { dailyScheduleId = id, title, description = "", startTime = start, icon = "sun" }))).GetProperty("id").GetInt32();
        var lunch = await Add("Prânz", "12:00:00");
        var breakfast = await Add("Mic dejun", "08:00:00");

        async Task<string?> First() => (await api.CreateClient().GetFromJsonAsync<JsonElement>("/api/v1/schedules"))
            .GetProperty("activities")[0].GetProperty("title").GetString();
        Assert.Equal("Mic dejun", await First());
        (await admin.PutAsJsonAsync($"/api/v1/admin/schedule-activities/order/{id}", new[] { lunch, breakfast })).EnsureSuccessStatusCode();
        Assert.Equal("Prânz", await First());
    }

    [Fact]
    public async Task SettingsValidateAndReachThePublicSite()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var bad = await admin.PutAsJsonAsync("/api/v1/admin/settings", new Dictionary<string, string> { ["social.facebook"] = "javascript:alert(1)" });
        Assert.Equal(HttpStatusCode.BadRequest, bad.StatusCode);
        (await admin.PutAsJsonAsync("/api/v1/admin/settings", new Dictionary<string, string> { ["site.name"] = "Grădinița Nouă" })).EnsureSuccessStatusCode();
        var settings = await api.CreateClient().GetFromJsonAsync<JsonElement>("/api/v1/site-settings");
        Assert.Equal("Grădinița Nouă", settings.GetProperty("site.name").GetString());
    }

    [Fact]
    public async Task PresentationVideoIsShownOnlyWithConsentOrWithoutChildren()
    {
        var admin = await api.SignInAsync(SuperEmail);
        var bytes = new byte[2048];
        "ftypisom"u8.CopyTo(bytes.AsSpan(4));
        var media = (await ReadAsync(await admin.PostAsync("/api/v1/admin/media", Upload(bytes, "film.mp4", "video/mp4"))))[0];
        var (id, publicId) = (media.GetProperty("id").GetInt32(), media.GetProperty("publicId").GetString()!);
        (await admin.PutAsJsonAsync("/api/v1/admin/settings", new Dictionary<string, string> { ["home.video"] = publicId })).EnsureSuccessStatusCode();
        await ReadAsync(await admin.PostAsJsonAsync("/api/v1/admin/media/approval", new { ids = new[] { id }, status = "Approved" }));

        async Task<string?> Shown() => (await api.CreateClient().GetFromJsonAsync<JsonElement>("/api/v1/site-settings")).GetProperty("home.video").GetString();
        Assert.Equal("", await Shown()); // children by default, no consent

        await ReadAsync(await admin.PutAsJsonAsync($"/api/v1/admin/media/{id}",
            new { title = "Film", altText = "", containsChildren = false, consentIds = Array.Empty<int>() }));
        Assert.Contains(publicId, await Shown());
    }

    [Fact]
    public async Task ContactFormIsStoredAuditedAndRateLimited()
    {
        var anonymous = api.CreateClient();
        var body = new { name = "Ana", email = "ana@example.com", message = "Aș dori să programez o vizită.", consent = true };
        for (var i = 0; i < 3; i++) Assert.Equal(HttpStatusCode.Accepted, (await anonymous.PostAsJsonAsync("/api/v1/contact", body)).StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, (await anonymous.PostAsJsonAsync("/api/v1/contact", body)).StatusCode);

        var admin = await api.SignInAsync(SuperEmail);
        var messages = await admin.GetFromJsonAsync<JsonElement>("/api/v1/admin/messages");
        Assert.Equal(3, messages.GetProperty("total").GetInt32());
        var audit = await admin.GetFromJsonAsync<JsonElement>("/api/v1/admin/audit?search=login");
        Assert.True(audit.GetProperty("total").GetInt32() > 0);
        var dashboard = await admin.GetFromJsonAsync<JsonElement>("/api/v1/admin/dashboard");
        Assert.Equal(3, dashboard.GetProperty("unreadMessages").GetInt32());
    }
}
