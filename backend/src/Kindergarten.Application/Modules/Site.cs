using FluentValidation;
using FluentValidation.Results;
using Kindergarten.Application.Abstractions;
using Kindergarten.Application.Common;
using Kindergarten.Application.Media;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Application.Modules;

public enum SettingType { Text, TextArea, Email, Url, Image, Video }
public sealed record SettingDefinition(string Key, string Section, string Label, SettingType Type, string Default = "", int MaxLength = 300);
public sealed record SettingDto(string Key, string Section, string Label, string Type, string Value, int MaxLength, string? Preview);

public static class SettingsCatalog
{
    private static SettingDefinition T(string key, string section, string label, string value) => new(key, section, label, SettingType.Text, value);
    private static SettingDefinition A(string key, string section, string label, string value) => new(key, section, label, SettingType.TextArea, value, 4000);
    private static SettingDefinition U(string key, string label) => new(key, "Rețele sociale", label, SettingType.Url);
    private static SettingDefinition I(string key, string section, string label) => new(key, section, label, SettingType.Image);

    public static readonly SettingDefinition[] All =
    [
        T("site.name", "Identitate", "Numele grădiniței", "Grădinița Curcubeul"),
        T("site.tagline", "Identitate", "Slogan", "Unde fiecare zi înflorește"),
        I("site.logo", "Identitate", "Logo"),
        T("contact.address", "Contact", "Adresă", "Strada Florilor nr. 1, București"),
        T("contact.phone", "Contact", "Telefon", "0700 000 000"),
        new("contact.email", "Contact", "Email", SettingType.Email, "contact@gradinita.example"),
        T("contact.hours", "Contact", "Program", "Luni – Vineri, 07:30 – 17:30"),
        new("contact.mapUrl", "Contact", "Link hartă", SettingType.Url, "", 1000),
        T("home.hero.title", "Pagina principală", "Titlu principal", "O lume colorată în care copiii cresc fericiți"),
        T("home.hero.subtitle", "Pagina principală", "Mesaj de bun venit", "Bine ați venit!"),
        A("home.hero.text", "Pagina principală", "Text de prezentare", "Învățăm prin joacă, într-un loc cald și sigur, alături de educatoare care cunosc fiecare copil pe nume."),
        I("home.hero.image", "Pagina principală", "Banner (imagine)"),
        new("home.video", "Pagina principală", "Film de prezentare (MP4 sau WEBM)", SettingType.Video),
        A("home.about.text", "Pagina principală", "Despre grădiniță (pagina principală)", "Suntem o comunitate mică și prietenoasă, unde curiozitatea este încurajată, iar fiecare copil are timp să descopere în ritmul lui."),
        I("home.about.image", "Pagina principală", "Fotografie „Despre noi”"),
        A("about.intro", "Despre noi", "Prezentare", "Grădinița noastră oferă un mediu educațional cald, în care joaca, mișcarea și creativitatea merg mână în mână."),
        A("about.mission", "Despre noi", "Misiune", "Să oferim fiecărui copil un început încrezător, într-un spațiu sigur și plin de bucurie."),
        A("about.vision", "Despre noi", "Viziune", "Copii curioși, empatici și autonomi, pregătiți să învețe toată viața."),
        A("about.values", "Despre noi", "Valori (câte una pe linie)", "Siguranță\nRespect\nCreativitate\nJoacă\nPrietenie\nAutonomie"),
        I("about.image1", "Despre noi", "Fotografia 1"),
        I("about.image2", "Despre noi", "Fotografia 2"),
        A("home.benefits", "Pagina principală", "Beneficii (câte unul pe linie, „Titlu | descriere”)",
            "Mediu sigur | Spații supravegheate, curate și gândite pentru cei mici.\nEducatoare dedicate | Atenție caldă pentru fiecare copil.\nJoacă și învățare | Activități care dezvoltă curiozitatea.\nMese echilibrate | Meniu variat, adaptat vârstei.\nAer liber | Mișcare și explorare în fiecare zi.\nComunicare deschisă | Părinții sunt parteneri."),
        U("social.facebook", "Facebook"),
        U("social.instagram", "Instagram"),
        U("social.youtube", "YouTube"),
        A("footer.text", "Subsol", "Text în subsol", "Un loc unde copilăria are culoare."),
        A("legal.privacy", "Legal", "Politica de confidențialitate", LegalDefaults.Privacy) with { MaxLength = 20_000 },
        A("legal.cookies", "Legal", "Politica de cookie-uri", LegalDefaults.Cookies) with { MaxLength = 20_000 },
    ];
}

public sealed class SiteSettingsService(IAppDbContext db, IClock clock)
{
    private async Task<Dictionary<string, string>> ValuesAsync(CancellationToken ct)
    {
        var stored = await db.SiteSettings.AsNoTracking().ToDictionaryAsync(s => s.Key, s => s.Value, ct);
        return SettingsCatalog.All.ToDictionary(d => d.Key, d => stored.GetValueOrDefault(d.Key, d.Default));
    }

    /// <summary>Image and video settings resolve to a URL, or "" when the picture is not cleared for publication.</summary>
    public async Task<Dictionary<string, string>> PublicAsync(CancellationToken ct)
    {
        var values = await ValuesAsync(ct);
        foreach (var d in SettingsCatalog.All.Where(d => d.Type is SettingType.Image or SettingType.Video))
        {
            if (!Guid.TryParse(values[d.Key], out var id)) { values[d.Key] = ""; continue; }
            var asset = await db.MediaAssets.AsNoTracking().Include(m => m.Consents).ThenInclude(c => c.MediaConsent)
                .FirstOrDefaultAsync(m => m.PublicId == id, ct);
            var blocked = asset is null || !MediaRules.IsCleared(asset, clock.Today) ||
                await db.GalleryImages.AnyAsync(i => i.MediaAssetId == asset.Id && i.Gallery.Visibility != GalleryVisibility.Public, ct) ||
                await db.GalleryVideos.AnyAsync(v => v.MediaAssetId == asset.Id && v.Gallery.Visibility != GalleryVisibility.Public, ct);
            values[d.Key] = blocked ? "" : ImageDto.UrlFor(id);
        }
        return values;
    }

    public async Task<IReadOnlyList<SettingDto>> AdminAsync(CancellationToken ct)
    {
        var values = await ValuesAsync(ct);
        return SettingsCatalog.All.Select(d => new SettingDto(d.Key, d.Section, d.Label, d.Type.ToString(), values[d.Key], d.MaxLength,
            d.Type == SettingType.Image && Guid.TryParse(values[d.Key], out var id) ? ImageDto.UrlFor(id, "thumb") : null)).ToList();
    }

    public async Task UpdateAsync(Dictionary<string, string> changes, CancellationToken ct)
    {
        var errors = new List<ValidationFailure>();
        var definitions = SettingsCatalog.All.ToDictionary(d => d.Key);
        foreach (var (key, value) in changes)
        {
            if (!definitions.TryGetValue(key, out var d)) errors.Add(new(key, "Setare necunoscută."));
            else if (value is null || value.Length > d.MaxLength) errors.Add(new(key, $"{d.Label}: maxim {d.MaxLength} caractere."));
            else if (value.Length == 0) continue;
            else if (d.Type == SettingType.Url && !(Uri.TryCreate(value, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps))
                errors.Add(new(key, $"{d.Label}: introduceți o adresă https."));
            else if (d.Type == SettingType.Email && !System.Net.Mail.MailAddress.TryCreate(value, out _))
                errors.Add(new(key, $"{d.Label}: adresă de email invalidă."));
            else if (d.Type == SettingType.Image && !(Guid.TryParse(value, out var id) &&
                await db.MediaAssets.AnyAsync(m => m.PublicId == id && m.Kind == MediaKind.Image, ct)))
                errors.Add(new(key, $"{d.Label}: imaginea nu există."));
            else if (d.Type == SettingType.Video && !(Guid.TryParse(value, out var videoId) &&
                await db.MediaAssets.AnyAsync(m => m.PublicId == videoId && m.Kind == MediaKind.Video, ct)))
                errors.Add(new(key, $"{d.Label}: videoclipul nu există."));
        }
        if (errors.Count > 0) throw new ValidationException(errors);

        var existing = await db.SiteSettings.ToDictionaryAsync(s => s.Key, ct);
        foreach (var (key, value) in changes)
        {
            if (existing.TryGetValue(key, out var setting)) setting.Value = value;
            else db.SiteSettings.Add(new SiteSetting { Key = key, Value = value });
        }
        await db.SaveChangesAsync(ct);
    }
}

public sealed record ContactInput(string Name, string Email, string? Phone, string Message, bool Consent, string? Website);
public sealed record ContactMessageDto(int Id, string Name, string Email, string? Phone, string Message, bool IsHandled, DateTime CreatedAt);

public sealed class ContactValidator : AbstractValidator<ContactInput>
{
    public ContactValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(200);
        RuleFor(x => x.Phone).MaximumLength(30);
        RuleFor(x => x.Message).NotEmpty().MinimumLength(10).MaximumLength(2000);
        RuleFor(x => x.Consent).Equal(true).WithMessage("Este necesar acordul pentru prelucrarea datelor.");
    }
}

public sealed class ContactService(IAppDbContext db, IValidator<ContactInput> validator)
{
    public async Task SubmitAsync(ContactInput input, CancellationToken ct)
    {
        // Honeypot: real visitors never fill this hidden field.
        if (!string.IsNullOrEmpty(input.Website)) return;
        await validator.ValidateAndThrowAsync(input, ct);
        db.ContactMessages.Add(new ContactMessage
        {
            Name = input.Name.Trim(), Email = input.Email.Trim(), Phone = input.Phone?.Trim(), Message = input.Message.Trim(),
        });
        await db.SaveChangesAsync(ct);
    }

    public Task<PagedResult<ContactMessageDto>> ListAsync(ListQuery q, CancellationToken ct)
    {
        var query = db.ContactMessages.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(q.Search)) query = query.Where(m => m.Name.Contains(q.Search) || m.Email.Contains(q.Search));
        return query.OrderByDescending(m => m.Id).ToPageAsync(q,
            m => new ContactMessageDto(m.Id, m.Name, m.Email, m.Phone, m.Message, m.IsHandled, m.CreatedAt), ct);
    }

    public async Task SetHandledAsync(int id, bool handled, CancellationToken ct)
    {
        (await db.ContactMessages.FindByIdAsync(id, ct) ?? throw new NotFoundException()).IsHandled = handled;
        await db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(int id, CancellationToken ct)
    {
        db.ContactMessages.Remove(await db.ContactMessages.FindByIdAsync(id, ct) ?? throw new NotFoundException());
        await db.SaveChangesAsync(ct);
    }
}

public sealed record ActivityLogDto(long Id, DateTime Timestamp, string? UserName, string Action, string EntityType, string? EntityId, string? Details);
public sealed record RecentContentDto(string Type, string Title, DateTime PublishedAt, int Id);
public sealed record MonthCountDto(string Month, int Count);
public sealed record DashboardDto(
    int Groups, int Galleries, int Photos, int Videos, int Announcements, int Events, int PendingMedia, int UnreadMessages,
    IReadOnlyList<MonthCountDto> PublishedPerMonth, IReadOnlyList<RecentContentDto> RecentContent, IReadOnlyList<ActivityLogDto> RecentActivity);

public sealed class DashboardService(IAppDbContext db, ICurrentUser user, IClock clock)
{
    public async Task<DashboardDto> GetAsync(CancellationToken ct)
    {
        var now = clock.UtcNow;
        var start = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(-5);

        var recent = new List<RecentContentDto>();
        var dates = new List<DateTime>();
        async Task Collect<T>(string type, IQueryable<T> set, System.Linq.Expressions.Expression<Func<T, RecentContentDto>> map) where T : PublishableEntity
        {
            var live = set.Where(x => x.Status == ContentStatus.Published && x.PublishedAt != null);
            recent.AddRange(await live.OrderByDescending(x => x.PublishedAt).Take(5).Select(map).ToListAsync(ct));
            dates.AddRange(await live.Where(x => x.PublishedAt >= start).Select(x => x.PublishedAt!.Value).ToListAsync(ct));
        }
        await Collect("Anunț", db.Announcements, a => new("Anunț", a.Title, a.PublishedAt!.Value, a.Id));
        await Collect("Galerie", db.Galleries.Where(g => user.Has(Permissions.Approve) || g.Visibility != GalleryVisibility.Restricted),
            g => new("Galerie", g.Title, g.PublishedAt!.Value, g.Id));
        await Collect("Eveniment", db.Events, e => new("Eveniment", e.Title, e.PublishedAt!.Value, e.Id));

        var activity = user.Has(Permissions.Audit)
            ? await db.AuditLogs.AsNoTracking().OrderByDescending(a => a.Id).Take(10)
                .Select(a => new ActivityLogDto(a.Id, a.Timestamp, a.UserName, a.Action, a.EntityType, a.EntityId, a.Details)).ToListAsync(ct)
            : [];

        return new(
            await db.Groups.CountAsync(ct),
            await db.Galleries.CountAsync(ct),
            await db.MediaAssets.CountAsync(m => m.Kind == MediaKind.Image, ct),
            await db.MediaAssets.CountAsync(m => m.Kind == MediaKind.Video, ct)
                + await db.GalleryVideos.CountAsync(v => v.MediaAssetId == null, ct),
            await db.Announcements.CountAsync(ct),
            await db.Events.CountAsync(ct),
            await db.MediaAssets.CountAsync(m => m.ApprovalStatus == ApprovalStatus.Pending, ct),
            user.Has(Permissions.Settings) ? await db.ContactMessages.CountAsync(m => !m.IsHandled, ct) : 0,
            Enumerable.Range(0, 6).Select(n => start.AddMonths(n))
                .Select(m => new MonthCountDto(m.ToString("yyyy-MM"), dates.Count(d => d.Year == m.Year && d.Month == m.Month))).ToList(),
            recent.OrderByDescending(r => r.PublishedAt).Take(8).ToList(),
            activity);
    }
}
