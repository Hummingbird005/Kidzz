# Arhitectură

## 1. Privire de ansamblu

```
Browser ──HTTPS──> Next.js 16 (App Router, SSR)  ──/api/*──> ASP.NET Core 10 Web API ──> SQL Server 2022
                                                                     └──> stocare fișiere (în afara wwwroot)
```

Browserul vede un singur origin: Next.js redirecționează `/api/*` către API (în producție poate face asta și reverse proxy-ul).
Astfel cookie-ul de autentificare este first-party, `HttpOnly`, `Secure`, `SameSite=Strict`, fără CORS și fără tokenuri în `localStorage`.
Server Components apelează API-ul direct (`API_INTERNAL_URL`).

## 2. Backend

| Proiect | Conținut |
|---|---|
| `Kindergarten.Domain` | entități, enum-uri, reguli de business pure (vizibilitate media, consimțământ, slug) |
| `Kindergarten.Application` | DTO-uri, validatori FluentValidation, servicii/use-case-uri, interfețe (`IAppDbContext`, `IFileStorage`, `IImageProcessor`, `ICurrentUser`) |
| `Kindergarten.Infrastructure` | `AppDbContext`, configurări EF, migrații, Identity, stocare media, procesare imagini, seed |
| `Kindergarten.API` | controllere publice și administrative, middleware, autorizare, rate limiting, Swagger |
| `Kindergarten.Tests` | teste unitare și de integrare (pe SQL Server real) |

Decizie: nu există câte un repository per entitate. `DbContext` este deja Unit of Work + Repository; serviciile
depind de interfața `IAppDbContext`, iar CRUD-ul comun stă într-o singură clasă de bază (`CrudService`).

## 3. Baza de date

Tabele Identity (`AspNetUsers` = ApplicationUsers, roluri, claims) plus:

| Tabel | Relații principale |
|---|---|
| Groups | 1-N Galleries, Events, DailySchedules; N-N Educators, EducationalPrograms |
| Educators, GroupEducators | rol în grupă (educatoare / personal auxiliar) |
| MediaAssets | fișier stocat; stare de aprobare; `ContainsChildren` |
| MediaConsents, MediaAssetConsents | N-N între fotografii și consimțămintele părinților |
| Galleries, GalleryImages, GalleryVideos | imagini ordonate; video încărcat sau extern (YouTube/Vimeo) |
| Announcements | slug unic, publicare programată, expirare, SEO |
| DailySchedules, ScheduleActivities | orar general (`GroupId` NULL) sau pe grupă |
| EducationalCategories, EducationalPrograms, EducationalActivities | program → activități pe domenii, perioadă, PDF |
| Events | dată, locație, grupă opțională |
| Documents | PDF din MediaAssets |
| SiteSettings | cheie/valoare (CMS) |
| ContactMessages | formular de contact, cu retenție |
| AuditLogs | cine, ce, când (fără valori personale) |

Toate au `CreatedAt/UpdatedAt/CreatedBy/UpdatedBy`; conținutul publicabil are `Status`, `PublishedAt`, `IsPublished` (coloană calculată) și `Slug` unic.

## 4. API

- Public (anonim, doar citire + contact): `/api/v1/{site-settings,groups,galleries,announcements,schedules,educational-programs,events,documents,media,contact}`
- Autentificare: `/api/v1/auth/{csrf,login,logout,me,password}`
- Administrare: `/api/v1/admin/...` — autorizare pe permisiuni + antiforgery pe POST/PUT/DELETE.
- Listele acceptă `page`, `pageSize`, `search`, `sort`, plus filtre specifice.

## 5. Frontend

```
src/app/(public)/   pagini publice (SSR)          src/features/{public,admin}/
src/app/admin/      CMS (client, TanStack Query)  src/components/{ui,illustrations,layout}/
src/services/       client API server/browser     src/lib/ src/types/ src/animations/ src/styles/
```

Modulele CMS sunt descrise declarativ (listă + câmpuri) și randate de o singură componentă `ResourcePage`.

## 6. Design system

- Paletă: Cream `#FFFBF3`, Ink `#2D2A4A`, Mint `#BFE8D4`, Sky `#BFE0F7`, Butter `#FFE9A8`, Peach `#FFD3BA`, Lavender `#DCD3F8`, Pink `#F9C9DA`, accent principal Violet `#5B4BB7` (contrast AA pe crem).
- Tipografie: Gabarito (titluri) și Figtree (text), ambele cu toate diacriticele românești, găzduite local.
- Componente: butoane „pill”, carduri rotunjite, umbre discrete, despărțitoare organice.
- Personaje SVG originale cu aceeași construcție: albinuță, fluturaș, buburuză, iepuraș, ursuleț; decor: nor, stea, floare, curcubeu.

## 7. Publicarea fotografiilor (regulă centrală)

Un fișier este vizibil anonim numai dacă **toate** sunt adevărate:
1. este aprobat de un Admin/SuperAdmin;
2. dacă apar copii: are cel puțin un consimțământ atașat și toate cele atașate sunt active și pentru site public;
3. este folosit de un conținut publicat (galerie publică, grupă, anunț, eveniment, document, setare);
4. nu face parte din nicio galerie privată.

Regula se verifică la fiecare cerere `/api/v1/media/{id}`, deci retragerea consimțământului are efect imediat.

## 8. Probleme și riscuri tehnice identificate

| Problemă | Soluție / limitare |
|---|---|
| `next/image` ar păstra în cache poze retrase | media din API este `unoptimized`; API-ul generează el variantele redimensionate |
| Metadate EXIF/GPS în poze | imaginile sunt re-encodate; originalul nu se păstrează |
| Metadate în video/PDF | nu sunt curățate automat; trebuie verificate înainte de încărcare |
| Rate limiting în spatele proxy-ului | `ForwardedHeaders` cu proxy-uri de încredere configurate |
| Upload mare prin proxy-ul Next.js | în producție se recomandă rutarea `/api` direct din reverse proxy |
| IIS nu poate fi testat în mediul de dezvoltare Linux | se livrează `web.config` și ghid; verificarea pe Windows rămâne de făcut |
| GDPR | funcționalitățile ajută, dar nu garantează conformitatea; vezi `docs/GDPR.md` |

## Performanța site-ului public

- **Fără `loading.tsx` pe paginile publice:** conținutul vine în primul HTML. În locul scheletului, meniul arată o bară cât se încarcă pagina următoare.
- **Fonturi:** câte un fișier per familie (`assets/fonts`), redus la alfabetul latin cu diacritice și preîncărcat prin `next/font/local`.
- **Animații în CSS**, fără bibliotecă. Slideshow-ul folosește derularea nativă cu scroll-snap și se descarcă la prima deschidere.
- **Albume pe evenimente.** O galerie poate aparține unui eveniment (`Gallery.EventId`). La ștergerea evenimentului albumul rămâne, iar un eveniment ciornă nu apare public prin album.
- **Caruselul** folosește derularea nativă cu scroll-snap, fără Swiper.
- **Validarea formularului de contact** (Zod) se descarcă abia când vizitatorul începe completarea.
