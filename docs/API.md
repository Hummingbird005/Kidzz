# API (`/api/v1`)

Documentația interactivă: `/swagger` (Development sau `Swagger__Enabled=true`). Erorile sunt `ProblemDetails`;
validările întorc `errors` pe câmpuri. Enum-urile sunt text.

## Public
| Metodă și rută | Parametri |
|---|---|
| `GET site-settings` | |
| `GET groups`, `GET groups/{slug}` | |
| `GET galleries`, `galleries/{slug}`, `galleries/categories` | `page`, `pageSize`, `group`, `category`, `search` |
| `GET announcements`, `announcements/{slug}` | `page`, `pageSize`, `search` |
| `GET schedules` | `groupId` (revine la orarul general) |
| `GET educational-programs` | `groupId` |
| `GET events` | `from`, `to`, `groupId` |
| `GET documents`, `GET sitemap` | |
| `GET media/{guid}` | `size=thumb|medium|full`; autorizat la fiecare cerere |
| `POST contact` | limitat ca rată |

## Autentificare
`GET auth/csrf` → `{ token }`, trimis în antetul `X-CSRF-TOKEN` la orice `POST/PUT/DELETE` sub `auth` și `admin`
(cereți un token nou după login). `POST auth/login`, `POST auth/logout`, `GET auth/me`, `POST auth/password`.

## Administrare (`admin/…`)
CRUD (`GET`, `GET {id}`, `POST`, `PUT {id}`, `DELETE {id}`) cu `page`, `pageSize` (max. 100), `search`, `sort` (`-camp` descrescător),
`status`, pentru: `groups`, `educators`, `galleries`, `announcements`, `schedules`, `schedule-activities` (`parentId`),
`categories`, `programs`, `activities` (`parentId`), `events`, `documents`, `consents`.

În plus:
- `galleries/{id}/media` (GET, POST listă de id-uri), `…/media/order`, `…/media/{itemId}`, `…/videos`, `…/videos/{id}`
- `schedule-activities/order/{scheduleId}`
- `media` (GET, POST multipart `files`), `media/{id}`, `media/approval`
- `users`, `settings`, `messages`, `audit`, `dashboard`, `lookups`

Ștergerea cere permisiunea `delete`; publicarea (și modificarea conținutului deja publicat) cere `publish`.
