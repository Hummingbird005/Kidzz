# Deployment

> Pașii pentru Windows/IIS nu au fost rulați: mediul de dezvoltare este Linux. S-au verificat publicarea `win-x64`,
> modul Production și proxy-ul Next.js. Faceți un test complet pe un server de probă înainte de lansare.

## Topologie

```
Internet ──HTTPS──> reverse proxy (IIS + ARR, sau nginx) ──┬── /api/*  ──> ASP.NET Core API (IIS)
                                                          └── restul  ──> Next.js (Node, 127.0.0.1:3000)
```

**Next.js nu se expune direct pe internet.** Proxy-ul lui intern nu adaugă `X-Forwarded-For`, doar îl transmite;
fără un reverse proxy în față, limitarea de rată pe IP poate fi ocolită. Reverse proxy-ul trebuie să adauge
`X-Forwarded-For` și să seteze `X-Forwarded-Proto: https`. Rutarea `/api` direct către API este recomandată.

## Backend pe Windows Server + IIS

1. Instalați rolul IIS și **ASP.NET Core 10 Hosting Bundle**, apoi `iisreset`.
2. `dotnet publish backend/src/Kindergarten.API -c Release -r win-x64 --self-contained false -o publish`
3. Creați un site IIS cu certificat HTTPS, application pool „No Managed Code”.
4. Creați dosare în afara site-ului, de ex. `D:\kidzz\storage`, `D:\kidzz\keys`; dați drept de scriere identității application pool-ului.
5. Setați variabilele din [SETUP.md](SETUP.md) la nivel de application pool (sau `environmentVariables` în `web.config`
   pe server, nu în repository). Setați și `ASPNETCORE_ENVIRONMENT=Production`.
6. Rulați `migrate`, apoi `create-superadmin`.
7. Verificați `https://api.exemplu.ro/health`.

`web.config` permite cereri de până la 210 MB (videoclipuri).

## Frontend

```bash
cd kindergarten-frontend
npm ci
API_INTERNAL_URL=https://api.exemplu.ro SITE_URL=https://www.exemplu.ro npm run build
API_INTERNAL_URL=https://api.exemplu.ro SITE_URL=https://www.exemplu.ro npm start -- -H 127.0.0.1 -p 3000
```

Rulați-l ca serviciu (systemd, NSSM sau PM2).

### Exemplu nginx

```nginx
server {
  listen 443 ssl;
  server_name www.exemplu.ro;
  client_max_body_size 210m;
  location /api/ { proxy_pass https://api.exemplu.ro; proxy_ssl_server_name on;
    proxy_set_header Host $proxy_host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto https; }
  location / { proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto https; }
}
```

Dacă proxy-ul este pe alt server decât API-ul, adăugați IP-ul lui în `Security__TrustedProxies__0`.

## Backup

Salvați **împreună** baza de date și `Storage__Root` (plus dosarul de chei). Testați restaurarea.
La ștergerea unui fișier la cererea unui părinte, stabiliți și cât timp mai există în backup-uri.
