# Testare

## Unitare și integrare (backend)

Testele de integrare folosesc un SQL Server real; creează o bază temporară și o șterg.

```bash
cd backend
KG_TEST_SQL="Server=localhost,1433;User Id=sa;Password=<parola>;TrustServerCertificate=True" dotnet test
```

## End-to-end și accesibilitate

Scriptul compilează, pornește API-ul și site-ul pe o bază nouă (porturile 5080 și 3000 trebuie să fie libere) și rulează
Playwright, inclusiv verificări axe WCAG 2 A/AA.

```bash
cd kindergarten-frontend
npm ci && npx playwright install chromium
KG_E2E_SQL="Server=localhost,1433;User Id=sa;Password=<parola>;TrustServerCertificate=True" ./e2e/run.sh
```

Baza `KgE2E_*` rămâne pentru inspecție; ștergeți-o când nu mai e necesară.

## Verificări suplimentare

`npm run typecheck`, `npm run build`, Lighthouse asupra `npm start`.

## CI

`.github/workflows/ci.yml` rulează la fiecare pull request și pe `main` testele backend, verificarea tipurilor și testele
end-to-end, fiecare cu un SQL Server temporar.
