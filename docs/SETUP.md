# Instalare și configurare

## SQL Server 2022

1. Instalați SQL Server 2022 (sau `docker compose up -d` pentru dezvoltare).
2. Creați baza `Kindergarten` și un login dedicat aplicației. Nu folosiți `sa` în producție.

```sql
CREATE DATABASE Kindergarten;
CREATE LOGIN kg_app WITH PASSWORD = '<parolă puternică>';
USE Kindergarten;
CREATE USER kg_app FOR LOGIN kg_app;
ALTER ROLE db_datareader ADD MEMBER kg_app;
ALTER ROLE db_datawriter ADD MEMBER kg_app;
```

Migrațiile au nevoie de drepturi de modificare a schemei (`db_owner`): rulați-le cu alt cont decât cel al aplicației.

## Configurare backend (variabile de mediu)

| Variabilă | Rol | Implicit |
|---|---|---|
| `ConnectionStrings__Default` | conexiunea SQL (**obligatoriu**) | – |
| `Storage__Root` | dosarul fișierelor încărcate, **în afara oricărui web root** | `storage/` lângă aplicație |
| `DataProtection__KeysPath` | cheile de criptare a cookie-urilor (obligatoriu pe IIS) | implicit ASP.NET |
| `Security__RequireHttps` | cookie `Secure`, HSTS, redirect | `true` în Production |
| `Security__TrustedProxies__0` | IP-ul unui reverse proxy de pe alt server | doar loopback |
| `Retention__ContactMessageMonths` / `Retention__AuditLogMonths` | retenție | 12 / 24 |
| `RateLimits__login` / `RateLimits__contact` | cereri pe IP (1 min / 10 min) | 10 / 5 |
| `Swagger__Enabled` | Swagger în afara mediului Development | `false` |

## Configurare frontend

| Variabilă | Rol |
|---|---|
| `API_INTERNAL_URL` | adresa API-ului. **Se citește și la build** (regulile de redirecționare `/api`) |
| `SITE_URL` | adresa publică, pentru canonical, sitemap, Open Graph |

Vedeți `kindergarten-frontend/.env.example`.

## Migrații

```bash
cd backend
dotnet tool restore
dotnet run --project src/Kindergarten.API -- migrate        # aplică migrațiile + rolurile și categoriile
# migrație nouă după modificarea entităților:
dotnet ef migrations add NumeMigratie -p src/Kindergarten.Infrastructure -s src/Kindergarten.API -o Persistence/Migrations
# script SQL idempotent pentru DBA:
dotnet ef migrations script --idempotent -p src/Kindergarten.Infrastructure -s src/Kindergarten.API -o migrate.sql
```

Comenzile `dotnet ef` cer `ConnectionStrings__Default` setat. După o migrație nouă, recompilați înainte de `--no-build`.

## SuperAdmin

Setați `KG_ADMIN_EMAIL`, `KG_ADMIN_PASSWORD` (minim 12 caractere, literă mare, mică, cifră, simbol) și opțional `KG_ADMIN_NAME`,
apoi `dotnet Kindergarten.API.dll create-superadmin`. Ștergeți variabilele după rulare.

## Primii pași în CMS

1. **Configurări site**: nume, contact, texte, politici (cele implicite sunt doar modele).
2. **Fotografii și video → Consimțăminte**: înregistrați acordurile părinților.
3. Încărcați fișiere, legați consimțămintele, apoi aprobați.
4. Creați grupe, personal, galerii; setați starea „Publicat”.
5. După un eveniment: **Evenimente → Album nou**, apoi adăugați fotografiile. Albumul apare în galerie la data evenimentului.

`seed --demo` adaugă grupe, orar, anunțuri, evenimente și un program exemplu (fără persoane și fără fotografii).
Tot ea pune pe prima pagină filmul de prezentare desenat, dacă setarea „Film de prezentare” nu a fost încă salvată. Se poate rula și pe o
instalare existentă: dacă există deja grupe, adaugă numai filmul. Îl schimbați din **Configurări site → Pagina principală**.
În film apare numele „Grădinița Curcubeul”, deci înlocuiți-l dacă grădinița are alt nume.
Editați-le sau ștergeți-le înainte de lansare.
