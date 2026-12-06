# Corner Cafe Digital Menu

Responsive React + TypeScript digital menu and owner admin workspace for **Corner Cafe**, powered by **InsForge** (PostgreSQL, Auth, Storage, and Realtime) and deployed on **Vercel**.

> Scope: Digital menu browsing and menu management only (no basket, checkout, ordering, WhatsApp, or payment flows).

## Architecture

- **Frontend**: React 19, TypeScript, Vite 8 (`dev.html` entry; `dist/` build output; `vercel.json` rewrite for `/admin`).
- **InsForge Client & Services**:
  - `src/lib/insforge.ts` — single `@insforge/sdk` client initialized with `VITE_INSFORGE_URL` and `VITE_INSFORGE_ANON_KEY`.
  - `src/types/database.types.ts` & `src/types.ts` — typed PostgreSQL row definitions and app models.
  - `src/services/authService.ts` — email/password login, session restoration, logout, and `public.menu_admins` allowlist verification.
  - `src/services/categoryService.ts` — category listing, creation, editing, ordering, activation/deactivation, and safe deletion.
  - `src/services/menuService.ts` — dynamic catalog loading, item CRUD, one-click availability toggle, soft deactivation, permanent deletion, and Realtime (`menu:public`) + focus revalidation sync.
  - `src/services/storageService.ts` — validated dish photo upload and cleanup in the `menu-images` bucket.
- **UI**:
  - `src/pages/MenuPage.tsx` — customer menu showing active categories and active items (including `SOLD OUT` items with a clear `SOLD OUT` badge), loading skeletons, and error/retry state.
  - `src/pages/AdminPage.tsx` — protected owner dashboard at `/admin` (or via footer **Manage menu**) for managing dishes, images, prices, availability, and categories.

## Environment Variables

Copy `.env.example` to `.env.local` for local development:

```env
VITE_INSFORGE_URL=https://your-project.region.insforge.app
VITE_INSFORGE_ANON_KEY=your-public-anon-key
```

Retrieve the values from your linked InsForge project:
- URL: `oss_host` in `.insforge/project.json`
- Anon key: `npx -y @insforge/cli secrets get ANON_KEY`

**Security**: Never place an InsForge Admin API Key (`ik_...`) or User API Key (`uak_...`) in `VITE_*` variables or commit `.env` / `.env.local` / `.insforge/` to Git.

## Database Schema & Security

Migrations live in `migrations/`:
- `public.menu_categories` — `id` (UUID PK), `name`, `slug` (unique), `description`, `display_order`, `is_active`, `created_at`, `updated_at`.
- `public.menu_items` — `id` (UUID PK), `category_id` (FK -> `menu_categories(id)` `ON DELETE RESTRICT`), `slug` (unique), `name`, `description`, `price` (`CHECK (price >= 0)`), `size_prices` (optional Full/Half/Quarter JSONB), `vegetarian`, `image_url`, `image_key`, `is_available`, `is_active`, `display_order`, `created_at`, `updated_at`.
- `public.menu_admins` — `user_id` (UUID PK -> `auth.users(id)` `ON DELETE CASCADE`), `created_at`.

Row Level Security (RLS):
- `anon` and non-admin `authenticated` users can only `SELECT` active categories and active items inside active categories (including `is_available = false` sold-out dishes). All writes are denied.
- Only users present in `public.menu_admins` (checked via `public.is_menu_admin()`) can view inactive records and perform `INSERT` / `UPDATE` / `DELETE` operations.
- Public self-registration is disabled in `insforge.toml` (`disable_signup = true`).

Apply migrations:

```sh
npx -y @insforge/cli login
npx -y @insforge/cli link --project-id ef0a7220-51f9-436f-b5d6-82ad4f9331eb
npx -y @insforge/cli db migrations up --all
```

## Storage Bucket (`menu-images`)

- Bucket name: `menu-images` (public read access for customer menu display).
- Dish images are stored under `items/<slug>-...` and both `image_url` and `image_key` are persisted in `public.menu_items`.
- Replacing an image uploads the new image first, updates the database record, and removes the previous `image_key` only after the database update succeeds.
- Permanently deleting a dish deletes the database row first and then cleans up `image_key`.

## Initial Menu & Image Migration

Run the idempotent migration script (uses the CLI's linked `.insforge/project.json` admin credentials locally via Node):

```sh
node scripts/migrate-menu-to-insforge.mjs
```

Pass `--force-upload` to re-upload existing image files.

### Initial Migration Report (`cornercafememunda`)

- **Total categories migrated**: 9 (`Al Faham`, `Shawarma`, `Breads`, `Chicken`, `Beef`, `Vegetarian`, `Juices`, `Evening Snacks`, `Hot Drinks`)
- **Total food items migrated**: 36
- **Total images identified**: 36 (`public/menu-items/*.webp`)
- **Successfully uploaded images**: 36 (stored in `menu-images/items/*.webp`)
- **Missing or unmatched images**: 0
- **Records requiring manual review**: 0

## Admin Account Provisioning

No owner account is hardcoded or auto-created. To grant the restaurant owner dashboard access:

1. In the **InsForge Dashboard → Authentication → Users**, create the owner account with their email and password (and mark email verified if email verification is enabled).
2. Copy the new user's UUID (`id` from `auth.users`).
3. Register that UUID in `public.menu_admins` using InsForge CLI:

```sh
npx -y @insforge/cli db query "INSERT INTO public.menu_admins (user_id) VALUES ('<OWNER_USER_UUID>') ON CONFLICT DO NOTHING;"
```

4. Open `/admin` (or click **Manage menu** in the footer) and sign in with the owner email and password.

## Local Development & Build

```sh
npm install
npm run dev
```

Production build check:

```sh
npm run build
```

## Vercel Deployment

1. In **Vercel → Project → Settings → Environment Variables**, add the following for both **Production** and **Preview**:
   - `VITE_INSFORGE_URL` = `https://i5me9tks.us-east.insforge.app`
   - `VITE_INSFORGE_ANON_KEY` = your project's public anon key (`npx -y @insforge/cli secrets get ANON_KEY`)
2. Keep the build command as `npm run build` and output directory as `dist`.
3. `vercel.json` rewrites `/admin` to `/index.html` for direct admin URL navigation.
4. Trigger a redeploy in Vercel after saving the environment variables.
