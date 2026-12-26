#!/usr/bin/env bash
# Builds everything, starts API + website on a fresh database, runs the end-to-end tests, then stops both.
# Required: KG_E2E_SQL = SQL Server connection string WITHOUT a database name.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${KG_E2E_SQL:?Set KG_E2E_SQL}"
work=$(mktemp -d)
export ConnectionStrings__Default="$KG_E2E_SQL;Database=KgE2E_$(date +%s)"
export Storage__Root="$work/storage" ASPNETCORE_ENVIRONMENT=Development ASPNETCORE_URLS=http://localhost:5080 RateLimits__login=200
export KG_ADMIN_EMAIL=e2e-admin@test.local KG_ADMIN_PASSWORD="E2e-$(openssl rand -hex 8)-Aa1!"
export E2E_ADMIN_EMAIL=$KG_ADMIN_EMAIL E2E_ADMIN_PASSWORD=$KG_ADMIN_PASSWORD

dotnet build -c Release ../backend/src/Kindergarten.API >/dev/null
project=$(cd ../backend/src/Kindergarten.API && pwd)
export ASPNETCORE_CONTENTROOT="$project"
api=(dotnet "$project/bin/Release/net10.0/Kindergarten.API.dll")
"${api[@]}" migrate >/dev/null
"${api[@]}" seed --demo >/dev/null
"${api[@]}" create-superadmin >/dev/null
npx next build >/dev/null

"${api[@]}" >"$work/api.log" 2>&1 & api_pid=$!
node_modules/.bin/next start -p 3000 >"$work/web.log" 2>&1 & web_pid=$!
trap 'kill $api_pid $web_pid 2>/dev/null || true; echo "Logs: $work"' EXIT
for url in http://localhost:5080/health http://localhost:3000/robots.txt; do
  for _ in $(seq 60); do curl -sf "$url" >/dev/null && break; sleep 1; done
done
npx playwright test "$@"
