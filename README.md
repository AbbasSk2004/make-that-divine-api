# Make That Divine — Content API

Express + TypeScript + Mongoose API behind the Next.js marketing site in
`../make-that-divine`. Public reads are cached by the frontend with ISR; admin
writes are gated by a JWT in an httpOnly cookie and trigger a revalidation
webhook so the cached site updates immediately.

## Setup

```bash
cp .env.example .env     # then fill in MONGO_URI, JWT_SECRET, REVALIDATION_SECRET
npm install
npm run seed             # creates the admin account (content is not seeded)
npm run dev              # http://localhost:5000
```

`REVALIDATION_SECRET` must match the value in the frontend's environment
(local: `../make-that-divine/.env.local`, production: Vercel project settings).

Every variable in `.env.example` is required (Cloudinary is all-or-nothing;
`COOKIE_DOMAIN` is optional) — the server refuses to boot when one is missing.

| Script              | Purpose                                       |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Watch mode via `tsx`                          |
| `npm run build`     | Compile to `dist/`                            |
| `npm start`         | Run the compiled server                       |
| `npm run seed`      | Ensure an admin account exists                |
| `npm run typecheck` | `tsc --noEmit`                                |

### Seeding

`npm run seed` only bootstraps the admin login. It never touches content —
MongoDB is the source of truth and the dashboard is the only writer — so the
script is idempotent and safe to run against production.

It is a no-op when any admin already exists, including one renamed from the
dashboard, so it cannot create a duplicate account. Flags:

- `--reset-password` — force `SEED_ADMIN_EMAIL`'s password back to
  `SEED_ADMIN_PASSWORD`. This is the recovery path for a forgotten password.
- `--force-create` — add an admin under `SEED_ADMIN_EMAIL` even though other
  accounts already exist.

There is no content seeder. A fresh database starts empty, and the public site
will render blank sections until content is entered in the dashboard.

## Routes

All paths are prefixed with `/api`.

### Public (read-only, no auth)

| Method | Path                  | Returns                                        |
| ------ | --------------------- | ---------------------------------------------- |
| `GET`  | `/public/content`     | The whole `SiteContent` payload in one request  |
| `GET`  | `/public/:collection` | One collection: `services`, `process`, `portfolio`, `testimonials`, `faq` |
| `POST` | `/public/messages`    | Submit the contact form — **5 per IP per 15 min** |

`POST /public/messages` is the only unauthenticated write in the API. It
responds with an acknowledgement only, never the stored document, so it cannot
be used to read anything back. There is no public `GET` for messages.

### Admin (requires the session cookie)

| Method   | Path                          | Purpose                                    |
| -------- | ----------------------------- | ------------------------------------------ |
| `POST`   | `/admin/auth/login`           | Sign in, sets the httpOnly cookie          |
| `POST`   | `/admin/auth/logout`          | Clear the cookie                           |
| `GET`    | `/admin/auth/me`              | Current admin, or 401                      |
| `PUT`    | `/admin/auth/profile`         | Update name / role / email / password      |
| `GET`    | `/admin/content`              | Full content for the editor                |
| `PUT`    | `/admin/content`              | **Bulk save** — one atomic publish         |
| `PUT`    | `/admin/sections/:section`    | `hero`, `about`, or `settings`             |
| `GET`    | `/admin/messages`             | Contact-form inbox, newest first           |
| `PATCH`  | `/admin/messages/:id`         | `{ isRead }` — omitted means mark as read  |
| `DELETE` | `/admin/messages/:id`         | Permanently delete a message               |
| `GET`    | `/admin/:collection`          | List a collection                          |
| `POST`   | `/admin/:collection`          | Create an item                             |
| `PUT`    | `/admin/:collection/reorder`  | Persist a new order (`{ ids: [...] }`)     |
| `PUT`    | `/admin/:collection/:id`      | Update one item                            |
| `DELETE` | `/admin/:collection/:id`      | Delete one item                            |
| `POST`   | `/admin/uploads`              | Cloudinary upload (base64 data URI)        |
| `DELETE` | `/admin/uploads/:publicId`    | Remove a Cloudinary asset                  |

`GET /health` is unprefixed and unauthenticated.

## How bulk save works

The dashboard stages edits and publishes them with one `PUT /admin/content`.
For each collection the service layer:

1. validates every incoming item first, so a bad payload cannot half-apply;
2. updates items whose `id` is a known `_id`, setting `order` to the array index;
3. inserts items carrying a client-generated id;
4. deletes stored items the payload no longer contains.

It then re-reads and returns the content, so the client learns the real database
ids of anything it just created. Any key the payload omits is left untouched.

## Notes

- **Passwords** use Node's built-in `scrypt` (memory-hard, no native module to
  compile). Format: `scrypt$N$r$p$salt$hash`, compared in constant time.
- **Cookies** default to `SameSite=Lax`, which covers same-site deploys
  (`localhost:3000` → `localhost:5000`, `app.com` → `api.app.com`). Only switch
  `COOKIE_SAMESITE=none` for genuinely cross-domain deploys, and it then
  requires `COOKIE_SECURE=true`.
- **Revalidation** is fire-and-forget. A frontend that is redeploying or
  unreachable logs a warning and never turns a successful save into a failure.
- Bulk save writes collection-by-collection without a cross-collection
  transaction, since MongoDB transactions require a replica set.
