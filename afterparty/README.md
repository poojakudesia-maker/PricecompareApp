# AfterParty · clickable UX prototype

A mobile-first, clickable prototype of AfterParty: plan a party or wedding, invite guests over WhatsApp or QR, and collect everyone's photos in one shared album. It's a design and interaction prototype only. There's no backend, no real login, uploads or payments. Everything is simulated in the browser.

## Run it

Open `index.html` in any modern browser. That's it: no build step, no server, no install.

- On a desktop it renders inside a 390 × 844 phone frame with the **Prototype controls** panel docked on the right (on windows narrower than 1100 px, open it with the yellow **⚙ Prototype** tab on the right edge).
- On a phone, or any window narrower than 520 px, the app fills the screen.
- The only network calls are to Google Fonts. Without them the app falls back to system fonts and still works.
- If your browser blocks scripts on `file://`, serve the folder instead: `python3 -m http.server` inside `afterparty/`, then open http://localhost:8000.

Login codes: **123456** works, **000000** behaves like an expired code, five wrong codes lock entry for 30 seconds. Any 10-digit Indian mobile number starting with 6–9 is accepted.

## Files

```
index.html               app shell + phone frame
css/tokens.css           colours (dark + light), type scale, spacing, radii, motion
css/base.css             reset, phone frame, layout helpers, keyframes, reduced motion
css/components.css       buttons, chips, cards, sheets, grid, camera, viewer, reel, paywall, controls…
js/data.js               mock events, guests, photos, gallery, contacts, menus, games, decor, plans
js/store.js              single in-memory store, event bus, selectors, helpers (latency, dates)
js/ui.js                 icons, shared components, sheets, modals, toasts, confetti, action dispatch
js/router.js             hash router with guards and loading skeletons
js/app.js                shell: bottom nav, offline banner, theme, 1-second clock, boot
js/controls.js           prototype controls panel
js/screens/*.js          one file per screen group
```

State lives in one object (`Store.state`). Mock data is rebuilt from `MOCK.build()` on every reset, with dates relative to "now" so countdowns always make sense. Network calls are faked with 300–900 ms delays so every loading state is visible. Tick **Remember state** in the controls to persist to localStorage.

## Screen map

| # | Screen | Route |
|---|--------|-------|
| 1 | Splash | `#/` |
| 1 | Onboarding cards (swipe, dots, skip) | `#/welcome` |
| 2 | Phone login + OTP | `#/login` |
| 3 | Home · My events (and empty state) | `#/home` |
| 4 | Create event (5 steps) | `#/create` |
| 5 | Event dashboard, host space 1 "Plan the event": Overview | `#/event/:id/overview` |
| 5 | Guests | `#/event/:id/guests` |
| 12 | Place, time & run of show | `#/event/:id/schedule` |
| 12 | Food & drinks menus | `#/event/:id/menu` |
| 12 | Games · Gifts · Decor · To-dos | `#/event/:id/games`, `/gifts`, `/decor`, `/prep` |
| 5/9 | Host space 2 "After party": Album | `#/event/:id/album` |
| 5/11 | Recap & reel | `#/event/:id/recap` |
| 6 | Invite design: AI-generated or upload your own, with preview | `#/event/:id/invite/design` |
| 6 | Invite builder + WhatsApp sheet + QR | `#/event/:id/invite` |
| 7 | Guest join | `#/join/:id` |
| 8 | Camera + gallery picker | `#/event/:id/camera` |
| 8 | Upload progress | `#/event/:id/uploads` |
| 9 | Photo viewer | `#/event/:id/photo/:photoId` |
| 10 | Reveal countdown + unlock animation | inside the album |
| 11 | Reel generator | `#/event/:id/reel` |
| 13 | Paywall + checkout | bottom sheet, opened from any locked feature |
| 13 | Pricing | `#/pricing` |
| 14 | Planner dashboard | `#/planner` |
| 15 | Profile & settings | `#/profile` |
| 15 | Delete account | `#/profile/delete` |
| 16 | 404 / generic error | `#/404`, `#/error` (any unknown route shows 404) |

Mock events: `evt_01` Riya & Kabir's Wedding (you host, free plan), `evt_02` Aanya turns 25 (past, archived), `evt_03` Diwali Night at Zoya's (live, you're a guest), `evt_04` Meher & Dev's Sangeet (you're a guest, already RSVPd, reveal locked), `evt_05` Mehta–Shah Sangeet (Planner Pro client event, no theme, 3 photos).

## Key scenarios

The controls panel has a one-click starting point for each.

1. Host: Guests tab → import contacts → share invite on WhatsApp → watch RSVPs arrive on Overview.
2. Guest: open `#/join/evt_03` → RSVP Going → Join the album → camera → pick/capture 12 → one fails (force failure is switched on) → Retry.
3. Guest: in the album, mark two of your photos "Only me", double-tap three to favourite, download a compressed copy.
4. Guest: Download original → paywall → Wedding Pass → UPI → success → original saved.
5. Host: Album → Set reveal → countdown → Reveal now (story unlock + confetti) → Recap → Make a reel → export with watermark → Remove watermark → pay.
6. Planner: `#/planner` (trial ends in 3 days) → add three client events → open one → Plan the event: schedule, food & drinks, games onto the schedule, gifts.
7. Offline: turn on Offline mode → upload → items show "Will upload when you're back online" → turn it off → they upload.
8. Logged out: open `#/join/evt_03` → Join → inline OTP sheet → back on the event.

## Edge cases covered

**Login:** invalid number, empty number, offline when sending, wrong OTP (shake + tries left), expired OTP, 30 s resend timer + resend link, 5 wrong tries locks for 30 s, auto-advance between boxes, backspace to previous box, paste or autofill a full code, return to the page you came from.

**Home:** empty state for a new user, events you host highlighted with two shortcuts (Plan the event and After party before the day; Reels & photos first once it's over), "You're invited" cards, Live and locked-reveal stickers on event cards, past events.

**Create event:** inline errors for type, name (empty or too short), date and venue; past-date note; venue search with no-match "use what I typed"; "Venue not decided yet"; optional theme; cover pick or mock upload; discard confirmation.

**Guests:** search, RSVP filters with counts, add manually, duplicate phone number, guest with no name (warning, then "Add without a name"), contacts permission denied / allowed, contacts already on the list are disabled, free-plan 50-guest limit (paywall with "add the first N only"), remove with confirm and undo.

**Invite:** a design must be chosen first (four AI designs with an optional vibe prompt and "make 4 new ones", or upload your own JPG/PNG with checks for non-images, HEIC and files over 10 MB, or a sample upload); every design is previewed before it's used; Share invite only appears once a design is chosen and disappears when the event starts (Start current event now in the controls shows this); live preview, Share disabled until title and message are filled, WhatsApp-style chat picker, copy link, QR sheet, expired link on an archived event (with reactivate).

**Guest join:** event not found (404), expired link, already RSVPd (shows status, can change), not logged in (inline OTP, then continues the action), host previewing their own link.

**Upload:** simulated camera with shutter flash and flip, gallery multi-select with order counter, per-photo progress with shimmer, concurrent uploads, forced failure with retry / retry all, cancel mid-upload with undo, offline queue that resumes on reconnect, file too large (compression note), HEIC (conversion note), video tiles with duration, free-plan 30-photos-per-guest limit, "Your photos are in!" with confetti.

**Album & viewer:** All / Mine / Favourites, empty album ("Be the first to post"), empty Mine and Favourites, lock badges, others' private photos never shown, "View as guest" toggle, swipe / arrow keys / buttons to browse, double-tap heart burst, long-press (or ••• button) action sheet, emoji reactions, compressed vs original download, paywall for originals, report with reasons, delete own photo, broken image with retry (fails again while offline), direct link to a private or deleted photo.

**Reveal:** host sets a reveal (30 s demo, 1 h, end of party, tomorrow, custom), blurred grid with countdown, host moves the time after guests saw the countdown (confirm for host, heads-up banner for guests), Reveal now, automatic unlock while watching, opening after the reveal shows the grid straight away, recap and reel stay locked until the reveal.

**Recap & reel:** stats, top photographers, "Photos you took", "Tagged in" marked Coming soon, four layouts, four tracks, hashtag chips (toggle + add your own), 9:16 animated preview, watermark on free, under-5-photos warning, no-photos block, export failure + retry, cancel export.

**Plan (host only, kept apart from album and recap):** place & time editing (moving the start time shifts the whole schedule, end after midnight), run of show seeded by event type with add / remove (undo), food menu (snacks, mains, desserts; Veg / Jain / Vegan / Contains-nuts) and drinks menu (mocktails, bar, hot drinks; Non-alcoholic / Alcoholic / Vegan), games by six categories added to the schedule, return gifts with quantity × cost budget, gifts received with thank-you tracking, decor ideas with swatches by theme, no-theme prompt, Before / During / After checklist with assignees, due times and overdue state, add task with validation.

**Paywall:** three plans, UPI and card, success with confetti, failure with retry or another method, pending that resolves on its own (even if you close the sheet), cancel mid-checkout keeps the event on Free.

**Planner:** trial ending in 3 days, active, expired (read-only), not subscribed (start trial), add client event with validation, summary stats, next-up card.

**Profile:** edit name, default privacy for new uploads, dark / light theme, notification toggles, data export, log out, delete account with typed confirmation.

**Global:** offline banner, 404 page, generic error page with retry, loading skeletons on first visit to each list screen, focus-visible rings, `prefers-reduced-motion` support (confetti and animations drop out).

## Design system

- **Type:** Bricolage Grotesque (display: chunky, a little irreverent) with DM Sans (body: compact, very legible at 13–15 px).
- **Colour:** a "golden hour" palette. Warm black `#14100D` base, sunset coral `#FF6B3D` for primary actions, mango `#FFC93C` for stickers and highlights, hot pink `#FF5C93` for hearts and live states, mint for success. The light theme uses cream `#FFF7F0` with a deeper coral `#B83C0B`. Every text colour was checked against every surface it sits on for WCAG AA (4.5:1).
- **Shape & motion:** pill buttons, 16–28 px radii, tilted sticker chips with an offset shadow when selected, spring easing on taps, shimmer on loading, confetti on reveal and payment.
- **Layout:** one primary action per screen, docked in the bottom third; 44 px minimum tap targets; bottom nav for Home, Camera, Album, Profile.
