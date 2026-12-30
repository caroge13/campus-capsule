# Campus Capsule 📍

**A map of the places you go, the memories you make, and the little moments in between.**

Campus Capsule is a map-first memory journal for Western University students. Explore familiar corners of campus, save places you want to visit, and pin memories to the spots where they happened. Revisit everything in a playful, scrapbook-inspired **Time Capsule**.

> **Status:** In development · Current milestone: **M6.0.3** · Western University campus only
>
> Campus Capsule is an independent personal project and is **not affiliated with or endorsed by Western University**.

## What you can do

- **Make the map yours.** Select a campus location or drop a custom pin (double-click on desktop; long-press on mobile) to save a memory with notes and photos.
- **Explore 54 curated campus places.** Discover buildings, libraries, student hangouts, residences, and memorable campus spots, with activity suggestions for selected locations. Chosen from quick scans of online Western student forums, as well as personal survey sent out.
- **Track where you've been.** Mark places as visited, including without writing a memory, and follow your progress through the campus catalogue.
- **Keep a wishlist.** Star places you want to visit and find them again on the map. Visiting a place removes it from your wishlist.
- **Get walking directions.** Plan a pedestrian route between map locations using an external routing service.
- **Open your Time Capsule.** Browse past memories in a fridge-magnet-inspired scrapbook, with photos and flexible dates (year, month, or exact day).
- **Choose how to save.** Continue as a guest on one browser, or sign in with Google to sync a private archive through Supabase. Export and import backups whenever you like.

## Built with

| Layer | Technology |
| --- | --- |
| App | React, TypeScript, Vite |
| Maps | MapLibre GL JS, OpenFreeMap |
| Local storage | IndexedDB, Dexie |
| Authentication and cloud archive | Supabase Auth (Google OAuth), Supabase Database and Storage |
| Walking routes | Valhalla routing service |
| Icons | Lucide React |

## Run locally

**Requirements:** Node.js 20.19+ or 22.12+ and npm.

1. Clone this repository and open it in your editor.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open the local address shown in your terminal (normally `http://localhost:5173`).

**Guest mode works without Supabase configuration.** To enable Google sign-in and cloud syncing, create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_SUPABASE_KEY
```

Then:

1. Create a Supabase project and run [`supabase/setup.sql`](supabase/setup.sql) in its SQL Editor. This sets up the private archive storage, permissions, and sync metadata.
2. Configure Google OAuth in Google Cloud and enable the Google provider under **Supabase → Authentication → Providers**. Set Google's authorized redirect URI to the Supabase callback: `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`.
3. Under **Supabase → Authentication → URL Configuration**, allow `http://localhost:5173/**` as a redirect URL. Add your deployed site URL there when deploying.
4. Restart the dev server, then test **Continue with Google**.

Use only the **public/publishable Supabase key** in `VITE_` environment variables. Never put a service-role key or a Google OAuth client secret in frontend files.

### Other commands

```bash
npm run build       # TypeScript check + production build
npm run preview     # Preview the production build locally
npm run typecheck   # TypeScript check
```

For deployment, configure the same two `VITE_SUPABASE_*` environment variables in your hosting provider and add its production URL to Supabase's allowed redirect URLs. No Google credentials are needed in the frontend environment.

## Your memories, your choice

- **Guest mode:** Memories and photos stay in that browser's local storage. Clearing browser data or switching devices can remove access to them.
- **Google account:** Memories are kept locally and can be synced to a user-specific, private Supabase archive. Guest and signed-in data are kept separate; they are **not** automatically merged.
- **Backups:** Export a ZIP backup and restore it later. Backing up before changing browsers or accounts is recommended.

Cloud storage is access-controlled, **not end-to-end encrypted**. As with any early-stage project, avoid storing highly sensitive personal information while the app is in development.

## What's next

Campus Capsule is being refined ahead of its first public release. Upcoming work includes a more physical Time Capsule opening experience, continued mobile and accessibility polish, and launch readiness testing.

## Map and project credits

Map data and tiles use [OpenStreetMap](https://www.openstreetmap.org/copyright), [OpenMapTiles](https://openmaptiles.org/), and [OpenFreeMap](https://openfreemap.org/). Walking directions currently use a public [Valhalla](https://github.com/valhalla/valhalla) routing endpoint intended for low-volume prototyping, so routes may occasionally be unavailable.

Made as an independent project inspired by the places and people that make campus feel like home. 💚