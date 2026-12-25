# D BUILDS

The home of D BUILDS — Building Myself. Building Things. Building My Future.

V1 of the D BUILDS website: a static Next.js (App Router) site with no
environment variables, databases or external services.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start       # serve the production build
npm run lint    # type-check
```

Requires Node.js 20.9+.

## Structure

```
app/                         routes
  page.tsx                   homepage
  myself/  things/  future/  the three builds
  things/awakened-creators/  Awakened Creators portal
  writing/                   archive + writing/[slug] article shells
  about/  follow/
  globals.css                the whole design system (tokens at the top)
components/                  Navigation, MobileMenu, Hero, BuildPillar,
                             LatestBuilds, ACUPortal, Newsletter, Footer, …
data/site.ts                 all content: pillars, latest builds, projects,
                             articles, films, social links
```

## Editing content

Almost everything lives in `data/site.ts`.

- **New essay:** add an entry to `articles`. It gets a page at
  `/writing/<slug>` and shows in the archive with an "in development" note
  until a body is added.
- **Social links:** add `{ label, href }` items to `socialLinks`. They appear
  in the footer and on `/follow`. The list is empty until real URLs exist.
- **Imagery:** the art plates in `components/BuildArt.tsx` and
  `components/PortalVisual.tsx` are abstract CSS stand-ins, to be swapped for
  real, optimized assets.

## Email list signup

`/free-guide` and the Follow the Build section use `components/SignupForm.tsx`.
It posts to `/api/subscribe` (`app/api/subscribe/route.ts`), which validates
the email and forwards it server-side to Kit as `email_address`. Kit sends the
confirmation email. *Awaken the Creator* is sold on Kindle
(https://www.amazon.com/dp/B0HVZFVK22), so `/free-guide` links to Amazon and
keeps the signup for general updates; the PDF is not hosted on this site.

- `KIT_FORM_ID` (optional): the Kit form to subscribe people to. Defaults to
  `10089499`.

## Not yet connected

- **Placeholders:** sections marked "In development" are honest placeholders,
  not unfinished content passed off as finished.

## Deployment

Deployed on Vercel from `main`. No environment variables are required.

## Theo's site (thedreamseries.com)

`public/dream-series/` is a separate, self-contained page for The Dream Series.
`next.config.ts` serves it when the visitor's domain is thedreamseries.com, and
keeps D Builds pages off that domain. To turn on the book button, paste the
store link into `BOOK.buy` near the bottom of `public/dream-series/index.html`.
