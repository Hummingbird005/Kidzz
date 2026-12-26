# Kidzz – platformă web pentru grădiniță

Site public + CMS pentru o grădiniță: **Next.js 16** (frontend) și **ASP.NET Core 10 Web API** (backend) peste **SQL Server 2022**.
Interfața este în limba română. „Grădinița Curcubeul” este un nume de exemplu, modificabil din CMS.

## Ce conține

- Site public: acasă, despre noi, grupe, galerie foto-video, noutăți, program zilnic, programă educațională, evenimente, contact, politici.
- CMS (`/admin`): dashboard, grupe și personal, galerii, bibliotecă media cu aprobare și consimțăminte, anunțuri, orar, programă,
  evenimente, documente, mesaje, utilizatori, configurări, audit.
- Roluri SuperAdmin / Admin / Editor (cu module permise per editor).
- Fotografiile devin publice numai cu aprobare și, dacă apar copii, consimțământ valabil; retragerea are efect imediat.

## Pornire rapidă (dezvoltare)

Cerințe: .NET SDK 10, Node.js 22+, Docker (sau un SQL Server 2022 existent).

```bash
export MSSQL_SA_PASSWORD='<o parolă puternică>'
docker compose up -d

cd backend
export ConnectionStrings__Default="Server=localhost,1433;Database=Kindergarten;User Id=sa;Password=$MSSQL_SA_PASSWORD;TrustServerCertificate=True"
export Storage__Root="$PWD/../storage"
dotnet run --project src/Kindergarten.API -- migrate
dotnet run --project src/Kindergarten.API -- seed --demo          # opțional: conținut de pornire
KG_ADMIN_EMAIL=dumneavoastra@exemplu.ro KG_ADMIN_PASSWORD='<minim 12 caractere>' \
  dotnet run --project src/Kindergarten.API -- create-superadmin
dotnet run --project src/Kindergarten.API                          # http://localhost:5080 (Swagger: /swagger)
```

```bash
cd kindergarten-frontend
npm ci
npm run dev                                                        # http://localhost:3000, CMS la /admin
```

## Documentație

| Document | Conținut |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | arhitectură, baza de date, riscuri |
| [docs/SETUP.md](docs/SETUP.md) | instalare, SQL Server, configurare backend/frontend, migrații, SuperAdmin |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Windows Server + IIS, Next.js în producție, backup |
| [docs/API.md](docs/API.md) | endpoint-uri |
| [docs/TESTING.md](docs/TESTING.md) | teste unitare, de integrare, end-to-end |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | culori, tipografie, personaje |
| [docs/GDPR.md](docs/GDPR.md) | ce face aplicația și ce trebuie verificat juridic/operațional |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | stare, limitări, pași următori |
