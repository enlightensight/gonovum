# GoNovum: volunteer recruitment site + admin CMS + referral tracking

A React website for gonovum.com, rebuilt in the Novum brand, with an admin panel where Novum staff can edit the website and track which clinics refer volunteers.

- **Website:** React 18 + Vite (`src/site`)
- **Admin panel:** `/admin` (`src/admin`)
- **API + database:** Node 24 + Express, using Node's built-in SQLite (`server/`, data in `data/gonovum.db`)

## Run it locally

```powershell
npm install
npm run dev
```

- Website: http://localhost:5173
- Admin: http://localhost:5173/admin

The first time the server starts, it creates an admin account and writes the login details to `data/ADMIN_LOGIN.txt`. Sign in, then change the password under **Settings & users**. You can also set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the environment before the first start.

`npm run seed` resets the website content, locations and studies to the original gonovum.com content. It doesn't touch submissions, referral sites or users.

## Referral tracking: how it works

1. In **Admin → Referral sites & QR**, create a site such as "Desert Springs Clinic". It gets a code (`DesertSpringsClinic`) and a link: `https://www.gonovum.com/?referral=DesertSpringsClinic`.
2. Download the QR code (PNG, or SVG for print) or print the ready-made poster.
3. When someone scans the QR code, the website:
   - logs one visit for that clinic (one per visitor per day);
   - remembers the code in their browser for 30 days (the latest scan wins), so it still counts if they browse other pages or come back later;
   - fills in **"How did you hear about us?"** with the clinic's name;
   - sends a **hidden `referral_code`** with every form (sign-up, eligibility survey, newsletter). The clinic is still credited even if the visitor changes the visible field;
   - ticks **"Referral / Word of Mouth"** on the eligibility survey automatically.
4. **Dashboard** and **Submissions** show submissions per clinic, scans, conversion, a daily chart and a CSV export.

Codes that arrive before a referral site exists are kept. They show as "Unrecognised" on the dashboard and are linked automatically once you create a site with that code.

You can change the parameter name, the live domain the QR codes use, and the remember period in **Settings**.

## What staff can edit (CMS)

The CMS follows the same workflow as the Lambda CDMO admin: draft → preview → publish.

**Pages** (`/admin/pages`) lists every page with its status:
- **Live**
- **Live · unpublished edits**
- **Offline**
- **Draft only**

Per page you can Edit, Preview, View live, Publish, Discard unpublished edits, Duplicate, Take offline and Delete. Built-in pages offer **Reset to original content** instead of Delete. **+ Create new page** asks for a title, address, SEO title and meta description, whether to show it in the menu and footer, and a starter layout (Blank, Information, Recruitment campaign, FAQ). New pages start offline.

**Visual editor** (`/admin/editor`) opens the real website with everything editable in place:
- click any text to type over it
- hover a photo and choose **Replace photo**
- use ↑ ↓ ✕ to reorder or delete list items, and **+ Add** for new ones
- **+ Add section** opens a layout gallery with 13 layouts: hero, text, photo & text, cards, steps, numbers, FAQ, open studies, testimonial, wide photo, video, call to action, sign-up form. Sections can go on custom pages and below any built-in page.
- each section's toolbar sets the background (light, white or dark) and can move, duplicate or delete it
- **⚙ Page settings** covers the page name, address, SEO title, meta description (with a Google preview) and menu/footer links
- edits autosave as a server-side draft. **Preview** opens `/<page>?preview=1`, which shows drafts to signed-in admins only. **Publish** makes the changes live and **Discard** throws them away.

Section layouts and page templates live in `src/shared/sections.js`, shared by the server and the admin. Page data is in the `pages` table, and drafts are in the `draft` columns of `pages` and `content`.

**All fields (form view)** lists the same content as plain forms, plus settings that aren't visible on the page, such as social links, the privacy URL and the eligibility answer options.

**Studies** and **Locations** each have their own editor. Studies hide themselves after their end date.

## Deploy

```powershell
npm run build
npm start
```

`npm start` serves the built site and the API from one Node process, on `PORT` (default 4000). Put it behind HTTPS (nginx, Caddy or a platform proxy). Keep `data/` and `uploads/` on persistent storage and back them up.

## Not included yet (test mode)

- Email notifications on new submissions. The recipient addresses are saved in Settings, but nothing is sent yet.
- A push of submissions into Novum's recruitment system or CRM.
- Migration of the old WordPress form entries.

## Static site on Netlify (no admin online)

The public site can run with no server. Netlify builds it from `netlify.toml`.

1. Edit content as usual in the local admin (`npm run dev`, then `/admin`).
2. Run `npm run export`. This saves the published content, studies and used photos to `public/data`, `public/uploads` and `public/__forms.html`.
3. Commit and push. Netlify rebuilds the site in about a minute.

In the static site:
- Forms (sign-up, eligibility survey, newsletter, Collaborate) go to **Netlify Forms**. See them in Netlify → Forms; set up email alerts under Forms → Form notifications.
- The referral code is still sent with every form. Visit counts, referral reports and QR-code tracking need the Node server.
- A study hides itself after its end date, as on the server.
- `/admin` is not included.
