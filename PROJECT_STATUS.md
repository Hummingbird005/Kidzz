# Starea proiectului

## Etape
| Etapă | Stare |
|---|---|
| 1 Analiză și arhitectură | finalizată |
| 2 Design system | finalizată |
| 3 Frontend public | finalizată |
| 4 Backend | finalizată |
| 5 Panou de administrare | finalizat |
| 6 Integrare | finalizată |
| 7 Testare și deployment | testare finalizată local; **deployment pe Windows/IIS neverificat** |

## Teste executate
- `dotnet test`: 48/48 (unitare și integrare pe SQL Server 2022 în container).
- Playwright: 10/10 fluxuri, inclusiv axe WCAG 2 A/AA pe paginile publice și de administrare, și ecran de 360px.
- `next build` cu verificare TypeScript; publicare `win-x64`; script de migrare idempotent.
- Manual: mod Production (cookie `Secure`, `HttpOnly`, `SameSite=Strict`), upload de 120 MB prin proxy.
- Lighthouse mobil (local, mediana a 3 rulări): acasă 94, contact 91, pagină de grupă 94; LCP sub 1 s, CLS 0. Accesibilitate, bune practici și SEO: 100 la ultima măsurare a paginii principale.

## Unde diferă de cerințe
- Endpoint-urile de administrare sunt sub `/api/v1/admin/…` (separare public/admin).
- Fără repository per entitate: servicii peste `IAppDbContext`.
- GSAP nefolosit. `next/image` nefolosit pentru fișierele din API, ca pozele retrase să nu rămână în cache; API-ul face redimensionarea.
- Paginile publice sunt randate la cerere (SSR), nu static, ca depublicarea să aibă efect imediat.
- Rolurile sunt cele trei fixe; SuperAdmin le atribuie și alege modulele unui Editor, dar nu creează roluri noi.

## Limitări cunoscute
- Performanța mobilă sub 90: se poate reduce JavaScript-ul (de ex. `LazyMotion`).
- Metadatele video/PDF nu sunt curățate; fără scanare antivirus a fișierelor.
- Fără autentificare în doi pași și fără resetare de parolă prin email (SuperAdmin setează o parolă nouă).
- Încărcările mari trec prin memoria proxy-ului Next.js dacă `/api` nu este rutat direct.
- Fără e-mail la mesajele de contact: se citesc în CMS.

## Următorii pași
1. Instalare de probă pe Windows Server + IIS.
2. Verificare juridică (docs/GDPR.md), texte și fotografii reale.
3. Versiuni ulterioare: conturi părinți, portal privat, notificări email, mesaje, mai multe locații.

## Structură
`backend/` (soluția .NET), `kindergarten-frontend/`, `docs/`, `docker-compose.yml`.
