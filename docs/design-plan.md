# Rituals: The Living Grimoire. Redesign and PWA plan

## Context

The prototype (`index.html`, one 6.6 MB file) is a private habit tracker called **Rituals**: daily list, calendar, 30-day history, ritual management, three themes and file backup. Its direction is right, but its borders look stretched, everything competes for attention, almost nothing moves, and it is not installable.

The goal is a premium, animated, offline-first PWA that feels like an enchanted royal grimoire. **Design is proven and approved before app development starts.**

**Decisions you made:** Blender 3D renders for art · on-device data only · same features plus ritual depth · Svelte 5 + Vite.

**Assumptions to correct if wrong**
- The two reference images are *visual motifs* (petal-by-petal rose dial, liquid-filled orb). Their file name and search box are not features to build.
- The product keeps the name "Rituals". "hestia" is only the folder name.

---

## 1. Prototype analysis

**Worth keeping:** the three-court idea, ruby/black/gold palette, medallion icons, stained glass as the hero, candle altar, private-by-default stance, and sound date and streak logic.

Measured in the running prototype at 1440×1000 and 375×812:

| Problem | Evidence | Consequence |
|---|---|---|
| **Stretched borders** | The source art is crisp. Palmettes and scrolls sit in the *stretch* zone of `border-image`, so they are pulled **4.3×** on the hero, **5.4×** on ritual rows and the shell, **34×** on the sidebar | Fix the construction as well as the art |
| **Muddy small borders** | One large frame is shrunk to 3–10% for buttons, day cells and filters | Each size needs its own drawing |
| **No hierarchy** | 26 ornate borders visible on the mobile Today page; the smallest filter is framed like the hero | Nothing feels precious |
| **Rose window wasted** | The original 12-petal dial is hidden (`.petal{display:none}`) behind a plain ring laid over a painted window | The best idea is decorative only |
| **Almost no motion** | Only candle flicker loops. Every tap rebuilds the page with `innerHTML`, so the progress bar's own transition can never play | Needs persistent components |
| **Mobile is a shrunken desktop** | First ritual starts 563 px down an 812 px screen (69%); navigation is at the top | Needs a thumb-first layout |
| **Hard to tap and read** | **29 of 29** buttons are under 44 px in a dimension (day buttons are 16 px wide); 63 of 89 text elements are 11 px or smaller | Fails basic accessibility |
| **Frame covers content** | Weekly totals and the sidebar note run under the border | Frames must reserve their own space |
| **Numerals misread** | Old-style figures make "13" look like "I3" | Use lining figures for data |
| **Themes are recolours** | Amethyst and Obsidian medallions are a CSS filter over the crimson set | Courts need their own materials |
| **Heavy** | 1.76 MB of uncompressed TTF fonts, 3.1 MB of art, all three courts loaded at once | Subset, split and lazy-load |
| **Not a PWA** | No manifest, no service worker | Build from scratch |
| **Behaviour gaps** | Sample data is saved as the user's own; the date does not roll over at midnight; browser `confirm()` pop-ups; daily-only habits | Fix in the rebuild |

---

## 2. Visual direction: "The Living Grimoire"

A royal book of vows kept in a cathedral at night. You light it by keeping your promises.

**Four rules that govern every decision**
1. **Light is information.** Kept rituals glow; unkept ones are cold metal and dark glass. A finished day is visibly brighter than an unstarted one.
2. **Ornament has rank.** One sovereign frame per screen. Everything else steps down (see §4).
3. **Magic is earned.** Calm at rest, dramatic only when the user acts.
4. **Function speaks plainly.** Lyrical headings, plain controls: navigation says "Today", never "Sanctum of Hours".

**Signature elements**
- **The Rose Window** (from your first reference): each petal *is* one of today's rituals. Completing it floods that petal with light. The percentage sits in the centre boss, with compass spikes at the four points.
- **The Vital Orb** (second reference): a clawed gold orb whose liquid level shows 30-day consistency. It sways with scrolling and settles.
- **Living gold:** rendered with surface normals, so highlights move with candlelight, pointer or tilt.
- **Wax seals** for completion, **moon phases** for time, **sigils** for milestones.

**Three courts, each with its own materials**

| | Crimson Court | Amethyst Crown | Obsidian Gold |
|---|---|---|---|
| Setting | Candlelit cathedral | Moonlit conservatory chapel | Black marble treasury |
| Metal | Antique gold, dark patina | Pale champagne gold | Burnished high-polish gold |
| Glass | Ruby | Violet, opal highlights | Smoked, amber core |
| In the air | Embers | Star dust, drifting petals | Flakes of gold leaf |
| Tracery | Pointed gothic | Quatrefoil and floral | Radiating acanthus |

**Avoid:** bevelled-gradient buttons, neon outer glows, lens flares, emoji or font-glyph icons, parchment clip-art, purple-blue "magic" gradients, constant sparkle.

---

## 3. Screen-by-screen UX plan

**Navigation.** Phone: bottom bar with Today · Calendar · **＋ (central wax seal)** · History · Rituals. Tablet: slim side rail. Desktop: the open book, with the rail as spine, main page left and companion page right.

| Screen | Purpose and layout | Signature moment |
|---|---|---|
| **Threshold** (launch) | Seal, then content. First launch about 2.5 s and skippable; later launches add no artificial delay | Rune circle draws itself, seal cracks, light spills out |
| **First Vow** (onboarding) | Choose a court → pick 1–3 suggested rituals or write one → done. No sample data. Offers installation early, because iPhone keeps browser and installed-app data separate | The chosen court lights up around you |
| **Today** | Compact rose window (about 38% of the phone height), then the ritual list, so at least three rituals show without scrolling. Swipe or arrows change day. Below: week strip, orb, candle altar | A petal ignites with each completion |
| **Ritual detail** *(new)* | Large medallion, current and best streak, month heat-map, schedule, note, sigils | Medallion turns and catches the light |
| **Calendar** | Month grid. Each day is a small gem filled by completion, with its moon phase. Tapping a day opens a summary sheet rather than leaving the page | The moon travels its arc as months change |
| **History** | 30 / 90 / 365-day view as a constellation: brighter star, better day. Plain list and totals alongside | Lines draw between consecutive kept days |
| **Reliquary** *(new, inside History)* | Earned sigils on velvet; unearned ones as empty engraved recesses with their conditions stated | Sigil is struck like a coin |
| **Rituals** (manage) | Reorder by drag or buttons, edit, archive, restore. Archiving keeps history; deletion is separate | Rows lift like loose pages |
| **Inscribe** (create/edit) | Bottom sheet on phone, right-hand page on desktop: name, note, category, symbol picker using real medallions, schedule | The name is written in gold ink |
| **Settings** | Court, motion (Full / Gentle / Still), sound (off by default), haptics, week start, hemisphere, backup and restore, install | Courts preview live |
| **System states** | Empty, offline, update ready, storage unavailable, import preview, delete, undo | In-world dialogs replace `confirm()` |

**Ritual depth rules**
- **Schedules:** every day, chosen weekdays, or *N* times a week. Changing a schedule applies from that day on and never rewrites history.
- **Streaks** count scheduled days only. Weekly targets count in weeks. Today stays "pending" until it ends.
- **Sigils:** 7, 30, 100 and 365-day streaks, first perfect week, full lunar cycle, and a return after a lapse. Encouraging; nothing is taken away.
- **Completion ceremony:** plays when the day's last ritual is kept. Under 3 s, skippable, once per day.

---

## 4. Design system

**Ornament ranks**

| Rank | Used for | Construction |
|---|---|---|
| I Sovereign | One per screen: rose window or dialog | Full sculpted frame with crests, live-lit |
| II Noble | Panels, sheets | Medium corners, beaded rail |
| III Common | Ritual rows, cards | Fine double rule, small corner studs |
| IV Plain | Filters, inputs, day cells | SVG hairline and state colour only |

**Frame construction (the border fix).** `OrnateFrame` is assembled from parts:
- Four **corners** at fixed size, never stretched. Each is rendered separately, because mirroring one would put its shadows on the wrong side.
- Four **rails** made of a small seamless motif that *repeats* a whole number of times.
- Optional **crests**, placed as separate centred pieces and hidden when space is tight.
- Three **optical sizes** (S/M/L), each modelled for its size instead of shrunk.
- Built-in padding, so the frame cannot cover content.

**Colour tokens (Crimson; other courts remap the same names)**

| Token | Value | Use |
|---|---|---|
| `abyss` / `velvet` / `raised` | `#080506` / `#1A0C10` / `#2A1218` | Background layers |
| `gold-shadow` / `gold` / `gold-light` | `#5E3B1E` / `#C9995A` / `#F6DCA4` | Metal, rules, focus |
| `glass-dark` / `glass` / `glass-lit` | `#3A0814` / `#B2172F` / `#FF5A5F` | Unkept → kept |
| `ink` / `ink-soft` | `#F7E8D2` / `#CDB6A2` | Text |

Body text targets 7:1 contrast, other text 4.5:1, checked automatically in every court. State is never shown by colour alone.

**Typography** (open-licence, self-hosted, subset to WOFF2)
- **Grenze Gotisch:** court names, large day numerals, illuminated initials. Rare.
- **Cormorant:** titles and ritual names, 20 px and up.
- **Alegreya Sans:** all interface text, replacing Inter. Lining, tabular figures for data.
- Scale: 13 · 15 · 17 · 21 · 27 · 36 · 52 px. **13 px minimum**; body is 15–17 px.

**Spacing and touch:** 4 px base; minimum target 48×48 px; safe areas respected.
**Icons:** 9 existing symbols re-sculpted as medallions so old backups still map, 6 new ones, plus an SVG line set for controls.
**Components:** OrnateFrame, SealButton, PlaqueButton, TextButton, RitualRow, RoseWindow, VitalOrb, Medallion, MoonPhase, GemDay, CandleAltar, Sigil, Sheet, Dialog, Field, SymbolPicker, SchedulePicker, NavBar/Rail, Toast with undo. Each has rest, hover, press, focus, disabled and completed states.

---

## 5. Asset generation and management

**Pipeline** (`art/`, repeatable from scripts)
1. **Model:** Python scripts build ornament in Blender from curves (acanthus, beading, tracery), so shapes can be regenerated and adjusted.
2. **Render:** headless Cycles, one shared lighting rig and gold material, 4× working size, transparent. Outputs colour, **surface normals** and a highlight mask.
3. **Process:** trim, test tiling seams, export AVIF plus WebP at 1×/2×/3×.
4. **Register:** a generated typed manifest holds sizes, slices and hashes. The app cannot reference an undeclared asset.

| Asset family | Contents |
|---|---|
| Frames | S/M/L corners, rails, crests |
| Rose window | Tracery for 1–12 petals (only the needed one loads), glass and petal-ID maps. Above 12 rituals, 12 petals fill proportionally |
| Orb, seals, medallions, sigils | Colour and normals |
| Court scenes | 3 depth layers each, in portrait and landscape |
| Moon | One sphere; phases computed by shader |
| Textures | Velvet, marble, damask, noise. Tileable |
| App icons | Standard, maskable, monochrome, splash |

Prototype artwork is used as reference only and does not ship.

**Main risk:** scripted acanthus can look mechanical. Phase 1 exists to test this first. Fallbacks, in order: hand-tuned curve profiles with sculpted displacement, then simpler gothic tracery (geometric, so it scripts well), then you supply painted scenes from prompts I write.

---

## 6. Animation and interaction

**Timing:** press 90 ms · small change 180 ms · reveal 420 ms · page 600 ms · ceremony up to 3 s. Movement has weight: heavy metal eases slowly, light is quick.

| Moment | Behaviour |
|---|---|
| **Keep a ritual** | State saves instantly, then: seal presses → wax spreads → spark travels to its petal → glass ignites → a candle lights. Never blocks the next tap |
| **Undo** | Light drains back; quieter and faster |
| **Buttons** | Highlight follows pointer; on touch, gold warms under the finger; press sinks 1–2 px |
| **Golden borders** | A glint travels the sovereign frame every 12–20 s. One frame at a time |
| **Page changes** | Page-turn with light spill through View Transitions; crossfade where unsupported |
| **Scroll** | 3-layer parallax, rose window condenses into the header, rows reveal once |
| **Atmosphere** | Fog, candle flicker that really lights nearby gold, up to 60 particles on phones and 180 on desktop |
| **Seals and runes** | Rotate only while loading, saving or celebrating |
| **Perfect day** | Every petal lit, window blooms, embers rise, sigil struck if earned |
| **Loading** | Rune ring shows real progress |

**Motion settings:** *Full*, *Gentle* (no parallax or particles) and *Still* (instant state changes, static light). The system's reduced-motion setting selects Still. No flashing above 3 per second. Tilt lighting is opt-in, since iPhone requires permission.

---

## 7. Technology and PWA architecture

| Concern | Choice |
|---|---|
| App | Svelte 5, TypeScript, Vite 8; single-page, small in-house router |
| Atmosphere, rose, orb, moon | OGL (small WebGL library) with custom shaders |
| Motion | CSS and Web Animations first; GSAP loaded only for ceremony timelines |
| Data | IndexedDB through Dexie; validated on every import |
| PWA | vite-plugin-pwa with a custom Workbox service worker |
| Tests | Vitest, Playwright (Chromium, WebKit, Firefox), axe, Lighthouse |

**Rendering layers:** (0) one fixed WebGL canvas behind the interface → (1) real HTML for all text and controls → (2) a small spark canvas that exists only during effects. If WebGL is missing or lost, pre-rendered stills take over and everything still works.

**Performance budgets** (mid-range phone)
- App code ≤ 130 KB compressed; fonts ≤ 130 KB; first view ≤ 900 KB in total; ≤ 4 MB per court cached.
- Main content within 2.5 s on 4G; tap response under 100 ms; 60 fps target.
- GPU textures ≤ 64 MB on phones. Rendering pauses when hidden or idle.
- Quality steps down automatically when measured frame time is too high.

**Offline:** app shell and current court are pre-cached; other courts download when chosen. Updates wait for the user's "Turn the page" prompt and never interrupt a session.

**Data model**
- `rituals` (id, name, note, category, symbol, order, createdOn, archivedOn, dated `schedules[]`), `completions` (ritualId, local date, timestamp), `sigils`, `settings`. Stable IDs and timestamps leave room for sync later.
- Port the prototype's logic from `index.html`: `dateKey`, `fromKey`, `offset` (429–431), `valid` (436), `streak` (444), `week` (445). Old `{habits, logs}` backups import without loss.

**Platform limits to design around**
- **iPhone storage:** Safari can clear a website's data after 7 days without use, and an installed app does not share data with the browser tab. Reports on installed-app exemption [disagree](https://developer.apple.com/forums/thread/710157), so the app requests persistent storage, encourages early installation and prompts for backups. To be tested on a real iPhone.
- **Scroll-driven animation:** in Chrome and [Safari 26](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/), and [recently in Firefox](https://infoq.com/news/2026/12/firefox-159-scroll-animations). Used as an enhancement only.
- **Haptics:** no web vibration support on iPhone; visual and optional sound feedback carry it.

**Structure**
```
art/            Blender scripts, materials, render and export steps
docs/           design direction, system, motion spec
prototype/      the original index.html, untouched
src/design/     tokens, courts, fonts, OrnateFrame and components
src/scene/      WebGL stage, shaders, quality control
src/motion/     timings, transitions, ceremonies
src/domain/     dates, schedules, streaks, moon, sigils (pure, tested)
src/data/       database, import/export, migration
src/screens/    one folder per screen
src/sw.ts       service worker
```

---

## 8. Roadmap

Each phase ends with something you can open and judge. Work stops at each **gate** for your approval.

**Phase 1: Visual proof.** Check Blender's download size, install it, and confirm headless GPU rendering on this M2. Produce one frame family, one medallion and a five-petal rose window, Crimson only. Show them on a studio page beside the prototype, resizable from 320 to 1920 px.
→ **Gate 1: is the gold good enough?** Nothing else starts until yes.

**Phase 2: Design completion.** Tokens, type, all components and states. Interactive Today, Calendar and Inscribe with fixture data on phone and desktop, then the remaining screens. The petal-ignition sequence at final quality.
→ **Gate 2: design approved.** This completes the UI/UX phase you asked for.

**Phase 3: Core app.** Domain logic with tests, database, old-backup import, Today, Inscribe, Rituals, Calendar, History, Settings.
→ **Gate 3: fully usable day to day.**

**Phase 4: Magic and depth.** Atmosphere, orb, page transitions, ceremonies, ritual detail, moon phases, sigils, onboarding, optional sound.

**Phase 5: Courts and PWA.** Amethyst and Obsidian material sets, offline, install, updates, icons.
→ **Gate 4: tested on your own phone.**

**Phase 6: Polish and release.** Performance, accessibility, device testing, hosting of your choice.

**First actions on approval:** move the prototype to `prototype/` unchanged, save §1–§7 into `docs/`, scaffold the project, then begin Phase 1. The folder is not a Git repository; I will initialise one and commit only when you say so, under your identity.

---

## Verification

Independent suites run at the same time in separate processes, capped so they don't overload the machine.

- **Borders:** automated check at 320, 375, 768, 1024, 1440 and 1920 px, at 1×/2×/3×. Corners keep exact proportions, rail tiles vary ≤ 10%, no visible seams, no content under a frame.
- **Logic:** unit tests for schedules, streaks, month ends, daylight saving, midnight rollover, moon phases against published dates, and old-backup import.
- **Journeys:** Playwright in three engines. Onboard → create → keep → undo → perfect day → export → wipe → import, plus offline launch and app update.
- **Visual:** screenshots of every screen × court × size, with motion frozen.
- **Accessibility:** axe, keyboard-only use, VoiceOver, 200% text, Still mode, 48 px targets, contrast in each court.
- **Performance:** budgets enforced in the build; frame-rate traces on a throttled profile and a real phone.
- **Real iPhone:** Playwright's WebKit is not iOS Safari, and Xcode is not in this Mac's Applications folder. Install, storage and gestures need your device, or an Xcode install.
