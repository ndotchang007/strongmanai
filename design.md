# Strongman AI — UI design rules

## Page title chrome (all in-app pages)

Every authenticated app screen (`data-current-page` on `body`) uses the **page title chrome** pattern. **Home** uses the page name **`Today — {split day}`** (from the active weekly split), not a greeting.

### At rest (scroll top)

- **Large title only** (`.app-page-title-chrome__title-large`): top-left, bold, separate font size from compact title. Extra inset above the text via `--app-title-chrome-expanded-top` (safe area + ~1.35rem); **not** applied to the glass bar.
- **Profile** (`.app-page-title-chrome__profile`): fixed viewport position (`--app-title-chrome-profile-top`), fixed size (`--app-title-chrome-profile-size`). **Never** moves or resizes during title transitions.
- Eyebrow, subtitle, meta, and page tools (Schedule, settings) can sit under the title; they hide when `is-bar-compact` applies.
- Page mains with chrome use **no extra `padding-top`** on `.dash-home` / `.create-main` — safe area lives in the chrome only (avoid double top margin).

### Scroll collapse (two steps — **do not merge or reorder**)

Triggered after ~**2px** scroll (`COLLAPSE_AT` in JS) — essentially the instant the user moves. Transition lock ~**130ms** (`LARGE_FADE_MS` ~75ms + buffer). Title/bar fades ~**70ms** (`--app-title-chrome-fade`, `--app-title-chrome-bar-fade`).

**Step 1 — large title fades only**

- Classes: `is-collapsed` **without** `is-bar-compact`; remove `is-expanded`.
- **Layout must not change**: same chrome height, padding, left alignment as expanded. Large `h1` stays `position: relative`, `text-align: left`; **opacity only** (~70ms). No bar, no compact title, no repositioning, no font-size tween on a single element.
- Implementation note: `.app-page-title-chrome.is-collapsed:not(.is-bar-compact)` keeps expanded `min-height`; compact inner / bar styles apply **only** under `.is-bar-compact`.

**Step 2 — glass bar + compact title together**

- After `LARGE_FADE_MS`, add `is-bar-compact` (+ `body.app-title-chrome-collapsed` for scroll padding).
- **Together**: full-width liquid glass bar (`.app-page-title-chrome__backdrop`, flush top, height = safe area + `--app-title-chrome-bar-body`) and **compact `h1`** (`.app-page-title-chrome__title-small`, centered in bar) **fade in** via opacity (~70ms). Large title is already hidden (off-screen clip when bar is active).
- Bar band height: `--app-title-chrome-bar-body` = profile top inset + profile height + bottom pad (`--app-title-chrome-bar-pad-y`).

### Scroll expand (reverse)

- Remove `is-bar-compact`, set `is-expanded`, clear `is-collapsed` — large title fades back in place; bar and compact title hide.

### Scroll thresholds (JS)

- **Collapse**: scroll &gt; `COLLAPSE_AT` (~2px).
- **Expand**: scroll ≤ `EXPAND_AT` (~0px) **and** scrolling up (avoids oscillation mid-page).
- Home scroll root: `.main-wrap` when not `dash-today-more-open`; else `window`.

### Title markup

- **Two separate `h1` elements** created by `ensureDualHeaders()` in `page-title-chrome.js` — never crossfade one node with `font-size` animation.
- Primary: `data-app-page-title` + `__title-large`. Duplicate: `__title-small` (text synced via `PageTitleChrome.setTitle`).
- `aria-hidden` follows **bar state**: compact title exposed only when `is-bar-compact`.

### Background treatment

- Glass bar: `backdrop-filter` blur + dark fill + hairline border (see `page-title-chrome.css`). **Hidden until step 2** (`is-bar-compact`).

### Implementation

| Piece | Path |
|------|------|
| Markup | `[data-app-page-title-chrome]`, `__backdrop`, `__inner`, optional `__tools` |
| Styles | `css/page-title-chrome.css` (via `page-shell.css`) |
| Behavior | `shared/page-title-chrome.js` (cache-bust query on `app-nav.js` load) |
| State classes | `is-expanded` / `is-collapsed` (title role), `is-bar-compact` (layout + glass + compact title) |

**Anti-patterns (caused past bugs):** applying `is-bar-compact` before large fade; centering or resizing large title during step 1; moving profile `top` between states; stacking safe-area padding on page mains; clipping large title to 1×1px before fade completes.

### Exclusions

- Marketing pages (`index.html`, blog, login, init), modals, and in-panel heroes are unchanged unless they adopt the same attributes deliberately.

## Dashboard color scheme

See `.cursor/rules/dashboard-color-scheme.mdc` for Today / Snapshot coaching colors (orange CTAs, white headers, gray subtext).
