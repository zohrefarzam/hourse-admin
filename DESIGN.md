# HorseTelex Admin: design system (agent guide)

Read this before changing any UI. It describes what the code already does, so new screens match the existing ones.
Tokens live in `src/app/globals.css`; shared pieces live in `src/components/ui`, `src/components/charts`, `src/components/layout`.
The UI is **English, left-to-right**, using HorseTelex's horse terminology (see section 7).

## 1. Character

Calm, precise, quiet. A data tool for people who read tables all day: warm neutral surfaces, one deep green, gold used sparingly.
Hierarchy comes from spacing, weight and hairlines, not from shadows or color blocks.

1. **Border-only surfaces.** Cards are white with a 1px hairline. No drop shadows on cards, tables or panels.
2. **Every control is a pill** (`rounded-full`): buttons, inputs, selects, tabs, pagination, nav items.
3. **Concentric radii.** Large containers `rounded-3xl`, cards/panels/tables `rounded-2xl`, rows `rounded-lg`, chart bar caps `rounded-md`, controls `rounded-full`. Inner radius = outer radius minus the gap.
4. **One floating layer.** Only `.glass` (login card, mobile header) gets blur + shadow. Nothing else floats.
5. **Motion is quick and meaningful** (section 6). It confirms a state change; it never decorates.
6. **Color is for meaning.** Forest = primary data and actions, gold = secondary/highlight, sage = tertiary. Status colors (red for errors) are reserved for status.

## 2. Where the look comes from

| Reference | What we took | What we could not read |
|---|---|---|
| ui.shadcn.com | Neutral token system, hairline borders, `ring` at ~50% for focus, dashboard patterns (stat cards, grouped sidebar, muted captions) | Component dimensions, fonts, shadows |
| beui.dev | Pill controls, concentric radii, border-only cards, the single glass layer, easings, press `scale(0.97)`, "under 300ms, exits faster, transform/opacity only" | Table/input/badge specifics |
| transitions.dev | Motion principles: shared tokens as CSS variables, compositor-only properties, never `transition: all`, honor `prefers-reduced-motion`, rise-in entrances, pill indicator that follows the active tab | Numeric durations and curves (page serves recipes as prose) |
| beautifului.dev | Ideas only: dotted canvas, shimmer loading, gliding sidebar hover, confidence-style meters | All CSS values (page returned markup without styles) |
| rareui.com | Nothing. The fetch was rate-limited (HTTP 429). | Everything |
| ui.aceternity.com | Ideas from "Card Spotlight" (glow that follows the pointer) and "Spotlight" (one beam fading in on a hero), rebuilt in plain CSS without Motion | Component source and values (code tabs did not render); only the Spotlight keyframe was readable |

Where a source gave no numbers, the values below are our own choices. Do not describe them as taken from those sites.

## 3. Tokens

### Color (`:root` in `globals.css`, exposed to Tailwind via `@theme`)

| Token | Value | Use |
|---|---|---|
| `forest` | `#183d32` | Primary action, key numbers, primary chart series, sidebar |
| `charcoal` | `#202a27` | Text. Use opacity steps: `/80` body, `/65` secondary, `/55` captions (never below `/50` for text) |
| `ivory` | `#f7f5ef` | Page background |
| `white` | `#fff` | Surfaces (cards, tables, inputs) |
| `gold` | `#b99a62` | Highlight: active icon, meters, hover on bars, "approved" badges |
| `sage` | `#a9b7a5` | Tertiary series, hover borders |
| `soft` | `#e9e8e1` | Meter/bar tracks, skeleton base, hover fills |
| `gold-ink` | `#7a6234` | Text on gold tints or ivory (5:1). Never use `text-gold` on light surfaces (2.6:1) |
| `sage-ink` | `#4a5a47` | Text on sage tints (6.5:1) |
| `line` | `rgb(32 42 39 / .09)` | Default hairline (`border-line`) |
| `line-strong` | `rgb(32 42 39 / .16)` | Control borders, hover borders (`border-line-strong`) |

Never use raw hex in components. Never use `border-soft`; use `border-line`.
Status: errors use Tailwind `red-50/200/800` (see `ErrorState`, login error). Do not invent other status colors.

### Type

Font: the system sans stack (`font-sans`).

| Role | Classes |
|---|---|
| Page title | `text-3xl font-extrabold text-forest` (via `PageHeader`) |
| Panel title | `text-base font-bold` |
| Body / table | `text-sm` |
| Caption / hint | `text-xs text-charcoal/60` |
| Big number | `text-3xl font-extrabold text-forest tnum` |

Numbers use `tnum` (tabular figures) and the helpers in `src/lib/format.ts` (`en-US` digits with `,` grouping, Gregorian `en-GB` dates).

### Space and size

4px grid. Page padding `px-4 sm:px-8`, section gap `space-y-6`, card padding `p-5 sm:p-6`, grid gap `gap-4`.
Control heights: `h-10` default, `h-11` on the login form. Controls in one row share a height. Touch targets at least 40px.

## 4. Components

| Piece | File | Rules |
|---|---|---|
| Panel | `ui/panel.tsx` | `rounded-2xl border border-line bg-white p-5 sm:p-6`; title + optional one-line hint |
| StatCard | `ui/stat-card.tsx` | Label, optional icon chip (`size-8 rounded-full bg-forest/10`), big value, optional `meter` (0–100, gold, animated), hint |
| Table | `ui/data-table.tsx` | `TableWrap` (rounded-2xl, scrolls horizontally) styles plain `<thead>/<tr>` itself: ivory header, hairline row dividers, `forest/[0.035]` row hover. Do not add row classes in pages. `Th` (muted, `text-xs`), `Td`; `right` prop means numeric/end-aligned. Latin data goes in `<bdi>` |
| Badge | `ui/data-table.tsx` | Pill with a tint fill, a matching 1px border and an ink text color: forest `/10` + `/20`, gold `/15` + `/35` + `gold-ink`, sage `/20` + `/50` + `sage-ink`, neutral, red. Short labels only |
| Table toolbar | `ui/data-table.tsx` | Result count above a table: white pill bar (`min-h-12 rounded-full border border-line bg-white px-5`), `text-sm text-charcoal/80`, numbers in `<b>` (semibold, full charcoal). Never a bare caption on the dotted canvas. Column headers (`Th`) use `text-charcoal/75` |
| Pagination | `ui/pagination.tsx` | One white bar (`rounded-full border border-line bg-white p-1.5`) under the table, so nothing floats on the dotted canvas. Start: "Page N of M". End: bordered prev/next pills plus `h-10` ghost page numbers (hover: forest tint), active page `bg-forest text-ivory`. Page numbers hide under `sm`. **Every table pages at 20 rows** (`PAGE_SIZE` in `lib/paging.ts`): SQL `limit/offset` when the table is backed by a query, `paginate()` when the rows are already in memory. Several tables on one page each use their own search param via `TablePager` (`hrefWith` keeps the others' params, `keepScroll` stops the jump to the top); it renders nothing when everything fits on one page |
| States | `ui/states.tsx` | `Skeleton` (shimmer), `EmptyState`, `ErrorState`. Every async region needs a Skeleton fallback and an error/empty state |
| Sidebar | `layout/admin-shell.tsx` | Floating `rounded-3xl bg-forest` panel with `m-3` inset. One highlight pill glides to the hovered/active item (`translateY`, 300ms ease-out). Item height 40 + gap 4 are constants: change both places together |
| Logo | `ui/brand.tsx` (`BrandMark`) | Arched-neck stallion facing left (toward the RTL text) with a thin gold crescent for the crest. Head takes `currentColor`, crest is always `fill-gold`: `text-ivory` on forest (sidebar), `text-forest` on ivory (login `size-16`, mobile header `size-7`). Mark sits at the start of the wordmark, so it is on the right in RTL. Never recolor the crest, rotate, or mirror it. App icons: `app/icon.svg`, `app/apple-icon.png`, `app/favicon.ico` (ivory stallion on a forest `rx=56` tile) |
| Nav icons | `layout/nav-icons.tsx` | Custom 24px line icons, stroke 1.6, round caps/joins, `currentColor`, with at most one small gold accent each (`fill-gold`/`stroke-gold`): overview gauge (gold hub), stallion head in outline from the logo (gold crest, drawn on the logo's 256 grid at stroke 17), studbook with a horseshoe, pedigree bracket (horse on the right, sire top, dam bottom in gold, same as the pedigree tree), data collection. Reused by the dashboard `StatCard`s. Draw new section icons on the same grid; use lucide for everything else |
| Filter form | `horses/filters.tsx` | HorseTelex-style passport search, applied on Search: name, father, name mother, dam sire, year of birth, FEI nr., studbook, UELN / studbook number (also matches reg and life number), microchip number (spaces ignored, partial match). Name fields match words in order across punctuation (`namePattern`: "chacco blue" finds CHACCO-BLUE). Results: exact name, then starts-with, then A-Z; no sort control. Clear all resets every field |
| Results page | `app/admin/horses/[id]/results`, `lib/results.ts` | Modelled on the HorseTelex Results horse page: header like the offspring report, then a toolbar count, a table (Date, City/Show, Country, Discipline as `sport / category / competition`, Comp. nr., Obst. height, Rank, Result, Prize in EUR) and `Pagination` (10 per page, set by the API). Data comes from the HorseTelex Results API by horse id, cached for hours, because `sport_history` is empty |
| Family tabs | `horses/family.tsx` | Arranged by dam line, as on HorseTelex. Siblings = the 1st dam level: heading "1st dam: NAME (sire × damsire), studbook, year", then all her offspring oldest first with this horse marked, plus counts of full, half (same dam) and half (same sire) siblings. Dam line = the same block per dam up to the 4th; the previous dam is marked "Nth dam" in her mother's list. No aunt/uncle/cousin wording |
| Horse table | `horses/horse-table.tsx` | Shared by every horse list. Columns follow the HorseTelex family table: Name, Birth year, Sire, Sex, Studbook, Sport level (`lib/sport.ts`, e.g. "Jumping 1.70 m"), Approved (check icon), Titles (predicates, truncated, full text in `title`), Results (`ResultsMark`: HorseTelex red R, white on `bg-destructive`, shown when `has_results`; links to `/admin/horses/<id>/results`; also in the horse page header). `parent="dam"` swaps Sire for Dam + Damsire. `highlight` = gold badge on one row; `relation` = neutral badge with the kinship to the viewed horse (Full sister, Half brother, from `siblingLabel` in `lib/pedigree.ts`; only on the 1st dam's offspring); `expand` = grey ⋯ button (`size-6 rounded-full bg-charcoal/45`, forest when open, `aria-expanded`) that opens a full-width row under it with that horse's offspring, for mares and stallions alike, so relatives can be compared on one page. `expand` can still return `href` to link out instead. The toggle is the one client component (`horses/expandable-row.tsx`); the detail is server-rendered and paged by `p<id>` |
| Pedigree tree | `horses/pedigree.tsx` | Bracket tree, horse on the left, ancestors to the right, sire branch on top. Connectors are `before/after` hairlines on logical sides: forest `/35` for the paternal half, gold `/60` for the maternal half; cells carry a 3px `border-s` in the same side color. Sire cell is solid forest with ivory text; dam's sire is a gold tint (`gold/15`, border `gold/50`); both plus the dam get a role chip. Missing ancestor: dashed `border-line-strong`, shows the unlinked name if the record has one, and ends its branch. Repeated ancestors get a sage `×N` pill and are listed under the tree with "paternal gens × maternal gens". `depth` is a prop; relationship logic lives in `lib/pedigree.ts` |
| Key ancestors | `horses/pedigree.tsx` (`KeyAncestors`) | Sire / dam / dam's sire cards, each with "(sire × dam's sire)". Sire `forest/[0.06]` tint, dam's sire `gold/10` tint, dam plain |
| Horse profile | `horses/profile.tsx` | The lines HorseTelex prints under a horse name, in the page header: Sport level (trophy chip, "Jumping up to 1.70 m"), Titles (predicates, forest), Breeding licences (`gek` studbook short names, italic), Riders. Each line only renders when it has data; no data, no block. Replaces the old "Performance" panel (raw scores were mostly 0 or codes). The ID panel likewise hides empty fields |
| Sex badge | `horses/sex-badge.tsx`, `lib/sex.ts` | Sex is always icon + word, never colour alone: Stallion (Mars icon, forest), Mare (Venus icon, gold), Gelding (Mars icon at 60% opacity, sage), Embryo (dashed outline, no icon), Unknown (neutral). Tooltip explains the sex (gelding: cannot breed). `SexLine` is the profile line under a horse name, like HorseTelex "Stallion 2012": badge, age ("14 years old"), birth year, and a note for geldings ("Cannot breed", or "Bred before being gelded" when offspring exist) and embryos. Sex codes 48–50 are normalised by `SEX_SQL` |
| Pill nav | `ui/pill-nav.tsx` | Segmented links for tabs, filters and sort (`rounded-full border border-line bg-white p-1.5`, items `h-10`, active `bg-forest text-ivory` + `aria-current`), optional count after the label. State lives in the URL |
| Offspring report | `app/admin/horses/[id]/offspring`, `horses/offspring-report.tsx` | A stallion's offspring page, opened from the ⋯ pill next to the name (`OffspringReportLink`) or a stallion row's ⋯. Stat cards (total, with sport level, in competition, approved), sex `SplitBar`, birth-year `ColumnChart` (tooltip gives age), highest jump level `BarList` (tallest first, unmapped codes in one bar), then the offspring table with sex filter and sort pills (default: highest sport level), 20 per page |
| Family tabs | `horses/family.tsx` | `PillNav` driven by `?tab=`, `Link scroll={false}`, no client state. Tabs: siblings, dam line (first to fourth dam, modeled on the HorseTelex dam-line page), offspring |
| Charts | `charts/*` | See section 5 |

New buttons: `press h-10 rounded-full bg-forest px-6 text-sm font-semibold text-ivory hover:bg-forest/90`. Secondary: `border border-line-strong bg-white` pill. Always add `press`.

## 5. Data visualization

Charts are plain HTML/CSS (no chart library). Keep it that way unless a chart truly needs one.

- One series: forest, no legend, direct value labels. Two or more: legend plus direct labels; fixed order forest, gold, sage; never cycle or invent hues.
- Never dual-axis. Thin marks, rounded data ends, recessive grid. Color never carries meaning alone (label or text value is always visible).
- Marks grow from their baseline on mount (`grow-x` from the left edge, `grow-y` from the bottom) with a small stagger (30 to 45ms per mark).
- Each mark has a `title` tooltip and the chart has an `aria-label` summarizing values.
- Flex children inside charts need `min-w-0`, or the chart overflows on 390px screens.

## 6. Motion

Tokens (CSS variables): `--ease-out: cubic-bezier(.16,1,.3,1)`, `--ease-in-out: cubic-bezier(.77,0,.175,1)`, `--dur-press: 120ms`, `--dur-quick: 180ms`, `--dur-base: 260ms`, `--dur-chart: 700ms`.

| Utility | Effect |
|---|---|
| `.press` | Transitions color/background/border/opacity/transform; `scale(0.97)` while pressed |
| `.page-enter` | Fade + 8px rise. Applied by `app/admin/template.tsx`, so it replays on every navigation |
| `.stagger` | Children rise in with 50ms steps (use on small grids of cards, max 4) |
| `.grow-x` / `.grow-y` | Chart marks growing from the baseline |
| `.shimmer` | 2.5s linear loading sweep |
| `.spotlight` | Gold radial glow that follows the pointer on hover (opacity fade only). `--x/--y` come from one `pointermove` listener in `AdminShell`, so any element inside the admin just needs the class. Used on `StatCard` and `Panel`; keep it off tables and controls |
| `.beam` | Login page only: one 1.6s fade/scale-in of a soft gold light behind the logo, then still |

Rules: animate `transform` and `opacity` only; name properties explicitly, never `transition: all`; entrances up to 300ms, exits faster; no motion longer than 300ms except chart growth and the login `.beam`; every animation is disabled under `prefers-reduced-motion` (already handled in `globals.css`, keep it that way for new utilities).

## 7. Language and direction

- `<html lang="en" dir="ltr">`. Use logical utilities only: `ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s/rounded-e`. Never `left/right/ml/mr/pl/pr/text-left/text-right`.
- Latin database values (horse names, studbooks, IDs, UELN/FEI) stay Latin. Names: `<span class="truncate"><bdi>name</bdi></span>` so they align to the start edge; identifiers: `<Ltr>` or `dir="ltr"`. Do not put `dir="auto"` on headings (Latin text flips to the left).
- Directional icons are mirrored by hand (back arrow `ArrowRight`, previous `ChevronRight`, next `ChevronLeft`). Non-directional icons stay as they are.
- Time axes read left to right (oldest on the left).
- Birth years in data are Gregorian; all dates are Gregorian via `dateFa`.
- Copy is plain English using HorseTelex terms; no exclamation marks on errors.

## 8. Layout

- Shell: floating sidebar (17rem) + content `max-w-7xl`, on the `.dotted` canvas (login and admin share it). Under `lg` the sidebar becomes a drawer opened from a glass header.
- Pages are `PageHeader` + sections separated by `space-y-6`. Wide tables scroll inside `TableWrap`, never the page.
- Data fetching pages wrap their async part in `<Suspense>` with a Skeleton sized like the final content (prevents layout shift).

## 9. Don'ts

- No shadows on cards, no gradients (except `.shimmer`, `.dotted`, `.glass`, `.spotlight`, `.beam`), no emoji as icons (use `lucide-react` or `layout/nav-icons.tsx`, 16 to 18px).
- No new colors, radii or fonts without updating this file and `globals.css` first.
- No sorting/filter state in client JS when a GET form or search params will do.
- No truncating button labels.

## 10. Before you finish a UI change

1. `npx next build` passes.
2. Look at it: screenshot at 1440px and 390px with headless Chrome (puppeteer-core, sign in by setting the `ht_session` cookie). Check LTR alignment, overflow, and the empty/loading/error states.
3. Tab through it: the focus ring is visible on every interactive element.
4. Reduced motion: nothing essential depends on an animation.
5. Strings use HorseTelex's English horse terms; numbers and dates use `src/lib/format.ts`.

## 11. shadcn/ui components

Real shadcn components (CLI, `components.json` with `rtl: false`) live in `src/components/ui/`: `select`, `input`, `checkbox`, `badge`, `table`. They are restyled to this system (pill triggers, `rounded-2xl` popovers, hairline borders). shadcn semantic tokens (`--primary`, `--popover`, `--border`, `--ring`…) are mapped onto the brand palette in `globals.css`.

- Add more with `npx shadcn@latest add <name>`. First check that `src/lib/utils.ts` (`cn`) exists; never let the CLI install a `cn` npm package.
- `ui/data-table.tsx` wraps shadcn `Table`/`Badge` as `TableWrap/Th/Td/Badge`, so pages keep one API.
- Radix Select: pass `dir="ltr"`; items cannot have an empty-string value (use a sentinel).
- Floating layers (select popovers) may carry one soft shadow; cards stay border-only.
