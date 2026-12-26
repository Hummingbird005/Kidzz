using Kindergarten.Application.Abstractions;
using Kindergarten.Domain.Entities;
using Kindergarten.Domain.Enums;
using Kindergarten.Domain.Rules;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Kindergarten.Infrastructure.Persistence;

public sealed class Seeder(AppDbContext db, RoleManager<IdentityRole> roles, UserManager<ApplicationUser> users, IFileStorage storage)
{
    /// <summary>Roles and reference data every installation needs. Safe to run repeatedly.</summary>
    public async Task SeedAsync()
    {
        foreach (var role in Roles.All)
            if (!await roles.RoleExistsAsync(role)) await roles.CreateAsync(new IdentityRole(role));

        if (await db.EducationalCategories.AnyAsync()) return;
        (string Name, string Icon, string Color, string Text)[] categories =
        [
            ("Limbă și comunicare", "book", "sky", "Povești, conversații și primii pași spre citit și scris."),
            ("Științe și explorarea mediului", "leaf", "mint", "Experimente, natură și curiozitate față de lume."),
            ("Activități matematice", "shapes", "butter", "Numere, forme și gândire logică prin joc."),
            ("Educație artistică", "palette", "pink", "Desen, muzică și expresie creativă."),
            ("Educație fizică", "activity", "peach", "Mișcare, coordonare și bucuria jocului în echipă."),
            ("Dezvoltare socio-emoțională", "heart", "lavender", "Emoții, prietenie și încredere în sine."),
            ("Activități practice", "scissors", "mint", "Îndemânare și autonomie în lucrurile de zi cu zi."),
        ];
        db.EducationalCategories.AddRange(categories.Select((c, i) => new EducationalCategory
        {
            Name = c.Name, Icon = c.Icon, Color = c.Color, Description = c.Text, SortOrder = i + 1,
        }));
        await db.SaveChangesAsync();
    }

    public async Task<string?> CreateSuperAdminAsync(string email, string password, string name)
    {
        await SeedAsync();
        if (await users.FindByEmailAsync(email) is not null) return "Există deja un utilizator cu acest email.";
        var user = new ApplicationUser { UserName = email, Email = email, DisplayName = name, EmailConfirmed = true, CreatedAt = DateTime.UtcNow };
        var result = await users.CreateAsync(user, password);
        if (result.Succeeded) result = await users.AddToRoleAsync(user, Roles.SuperAdmin);
        return result.Succeeded ? null : string.Join(" ", result.Errors.Select(e => e.Description));
    }

    /// <summary>
    /// Puts the drawn presentation film on the home page, through the media library like any other file.
    /// Once an administrator has saved this setting, even as empty, their choice stays.
    /// </summary>
    public async Task SeedFilmAsync(string path)
    {
        const string key = "home.video";
        if (await db.SiteSettings.AnyAsync(s => s.Key == key)) return;
        await using var content = File.OpenRead(path);
        // Drawn characters only, so there is nobody to ask for consent.
        var film = new MediaAsset
        {
            Kind = MediaKind.Video, Title = "Film de prezentare", ContentType = "video/mp4", SizeBytes = content.Length,
            ContainsChildren = false, ApprovalStatus = ApprovalStatus.Approved, ApprovedAt = DateTime.UtcNow,
        };
        film.StorageKey = film.PublicId.ToString("N");
        await storage.SaveAsync($"{film.StorageKey}/file.mp4", content, default);
        db.MediaAssets.Add(film);
        db.SiteSettings.Add(new SiteSetting { Key = key, Value = film.PublicId.ToString() });
        try { await db.SaveChangesAsync(); }
        catch { storage.DeleteFolder(film.StorageKey); throw; }
    }

    /// <summary>Optional starting content, editable from the CMS. Contains no people and no photos.</summary>
    public async Task SeedDemoAsync()
    {
        await SeedAsync();
        if (await db.Groups.AnyAsync()) return;
        var now = DateTime.UtcNow;
        T Live<T>(T e) where T : PublishableEntity { e.SetStatus(ContentStatus.Published, now); return e; }

        (string Name, Mascot Mascot, int From, int To, string Short)[] groups =
        [
            ("Grupa Albinuțelor", Mascot.Bee, 2, 3, "Primii pași în colectivitate, cu multă răbdare și îmbrățișări."),
            ("Grupa Fluturașilor", Mascot.Butterfly, 3, 4, "Curiozitate, culoare și jocuri care dau aripi imaginației."),
            ("Grupa Buburuzelor", Mascot.Ladybug, 4, 5, "Descoperim lumea prin experimente, povești și prietenie."),
            ("Grupa Iepurașilor", Mascot.Bunny, 5, 6, "Energie, autonomie și proiecte duse până la capăt."),
            ("Grupa Ursuleților", Mascot.Bear, 6, 7, "Pregătire veselă și încrezătoare pentru școală."),
        ];
        var created = groups.Select((g, i) => Live(new Group
        {
            Name = g.Name, Slug = Slug.From(g.Name), Mascot = g.Mascot, AgeFromYears = g.From, AgeToYears = g.To,
            ShortDescription = g.Short, SortOrder = i + 1,
            Description = g.Short + " Ziua îmbină rutina care oferă siguranță cu activități alese după interesele copiilor.",
            EducationalInfo = "Activitățile urmăresc domeniile de dezvoltare din curriculum, în ritmul fiecărui copil.",
        })).ToList();
        db.Groups.AddRange(created);

        var schedule = Live(new DailySchedule { Name = "Programul zilnic" });
        (int H, int M, string Title, string Icon, string Text)[] day =
        [
            (7, 30, "Primirea copiilor", "sun", "Bun venit, joc liber și discuții de dimineață."),
            (8, 0, "Micul dejun", "utensils", "Începem ziua cu o masă echilibrată."),
            (9, 0, "Activități educative", "book", "Ateliere pe domenii, în grupuri mici."),
            (10, 30, "Activități în aer liber", "trees", "Mișcare și explorare în curte."),
            (12, 0, "Prânz", "soup", "Masa de prânz, cu deprinderi de autonomie."),
            (13, 0, "Odihnă", "moon", "Somn sau relaxare cu o poveste."),
            (15, 0, "Gustare", "apple", "Fructe și gustare ușoară."),
            (16, 0, "Activități recreative", "music", "Muzică, jocuri și creație până la plecare."),
        ];
        for (var i = 0; i < day.Length; i++)
            schedule.Activities.Add(new ScheduleActivity
            {
                StartTime = new(day[i].H, day[i].M), Title = day[i].Title, Icon = day[i].Icon, Description = day[i].Text, SortOrder = i + 1,
            });
        db.DailySchedules.Add(schedule);

        db.Announcements.AddRange(
            Live(new Announcement
            {
                Title = "Înscrieri pentru noul an", Slug = "inscrieri-pentru-noul-an", IsImportant = true, AuthorName = "Secretariat",
                Summary = "Au început înscrierile. Vă așteptăm să ne cunoașteți.",
                ContentHtml = "<p>Au început înscrierile pentru anul următor.</p><h3>Ce aveți de făcut</h3><ul><li>Sunați-ne pentru o vizită.</li><li>Completați cererea de înscriere.</li></ul>",
            }),
            Live(new Announcement
            {
                Title = "Atelierele de iarnă", Slug = "atelierele-de-iarna", AuthorName = "Secretariat",
                Summary = "Săptămâna aceasta construim decorațiuni și spunem povești de iarnă.",
                ContentHtml = "<p>Copiii vor lucra decorațiuni din materiale naturale și vor asculta povești de iarnă.</p>",
            }));

        db.Events.AddRange(
            Live(new Event { Title = "Ziua porților deschise", Slug = "ziua-portilor-deschise", StartsAt = now.Date.AddDays(21).AddHours(8), EndsAt = now.Date.AddDays(21).AddHours(11), Location = "Grădiniță", Description = "Veniți să vedeți sălile și să cunoașteți echipa." }),
            Live(new Event { Title = "Atelier părinți și copii", Slug = "atelier-parinti-si-copii", StartsAt = now.Date.AddDays(35).AddHours(14), Location = "Sala de festivități", Description = "Pictăm și construim împreună." }));

        var categories = await db.EducationalCategories.OrderBy(c => c.SortOrder).ToListAsync();
        var program = Live(new EducationalProgram
        {
            Title = "Lumea din jurul nostru", Slug = "lumea-din-jurul-nostru", Groups = created,
            Description = "Proiect tematic în care copiii observă natura, oamenii și anotimpurile.",
            PeriodStart = DateOnly.FromDateTime(now), PeriodEnd = DateOnly.FromDateTime(now.AddMonths(3)),
        });
        (string Title, string Objective)[] activities =
        [
            ("Povestea anotimpurilor", "Ascultă și repovestește în cuvinte proprii."),
            ("Micii cercetători", "Observă, întreabă și face predicții simple."),
            ("Numărăm comorile naturii", "Numără și grupează după formă și mărime."),
            ("Atelier de culori", "Exprimă idei și emoții prin desen."),
        ];
        for (var i = 0; i < activities.Length; i++)
            program.Activities.Add(new EducationalActivity
            {
                Category = categories[i % categories.Count], Title = activities[i].Title, Objectives = activities[i].Objective,
                Description = "Activitate în grupuri mici, cu materiale potrivite vârstei.", SortOrder = i + 1,
            });
        db.EducationalPrograms.Add(program);
        await db.SaveChangesAsync();
    }
}
