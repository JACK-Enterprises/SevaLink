---
name: LabourSathi Bento
colors:
  ink: "#000000"
  ink-muted: "#5a5e52"
  canvas: "#f3f3f1"
  surface: "#ffffff"
  primary: "#d2e823"
  primary-pressed: "#c1d615"
  wash: "#ebffc5"
  lavender: "#e9c0e9"
  cobalt: "#2665d6"
  cobalt-deep: "#061492"
  maroon: "#780016"
  forest: "#254f1a"
  mustard: "#d6a337"
  divider: "#c7c8cb"
typography:
  family: Inter
  display: { size: 80px, weight: 800, lineHeight: 1, tracking: -0.043em }
  heading: { size: 51px, weight: 800, lineHeight: 1.06, tracking: -0.043em }
  title: { size: 28px, weight: 800, tracking: -0.024em }
  body: { size: 16px, weight: 400, lineHeight: 1.5, tracking: -0.01em }
rounded:
  input: 8px
  small: 20px
  card: 28px
  pill: 9999px
---

# LabourSathi design system

Adapted from the "Bento" style reference (styles.refero.design) that the owner chose on 11 Dec 2026. It replaces the earlier marigold ride-app look. The product was renamed from SevaLink to LabourSathi on 12 Dec 2026 and the look was kept at the owner's request. Tokens live in `app/globals.css`; shared parts in `components/ui.tsx`.

## Rules

- **Outline is elevation.** Every card, button, input and tile has a 2px black border. No shadows, no blur.
- **One action colour.** Lime is the only primary button fill. Secondary buttons are white with a black border. Black buttons are for the strongest action on a lime surface.
- **Fills are decoration, not actions.** Lavender, cobalt, cobalt deep, maroon, forest and mustard colour tiles and bands. Text on them is pure black or white (lime is allowed for large headings on maroon and cobalt deep).
- **Shapes.** Buttons and chips are pills. Cards are 28px. Inputs and the floating navigation bar are 8px.
- **Type.** Inter, as the free substitute for the reference's proprietary face. Headings are 800 with tight tracking.
- **Status.** Always a word plus a colour: forest for good, maroon for bad, lavender for waiting.

## Layout

- Landing: full-bleed bands (lime, cobalt, canvas, maroon), content capped at 1200px.
- Phone app screens: canvas background, stacked cards, bottom tab bar with a lime pill for the current tab.
- Desktop app screens: floating white navigation bar; admin uses a left sidebar.

## Signature

The 6-digit completion code: white outlined tiles on a cobalt deep card, arriving one digit at a time (disabled for reduced motion).

## Plain words

Write for someone who has never used a booking app. Short sentences, one action at a time, everyday words ("first half", not "advance"; "price agreed", not "locked"). Every job screen starts with the lavender "what to do now" card (`components/status-guide.tsx`): step number, one title, one instruction, a Listen button and a link to `/help`. Service tiles carry examples under the name.

## Scroll motion

`components/reveal.tsx` brings blocks in as they scroll into view: tiles pop, numbered steps slide from alternate sides, lists rise. Content is visible without JavaScript and nothing is hidden for people who ask for reduced motion. The landing and help pages show a cobalt progress bar, and the hero phone straightens as you scroll (CSS scroll timelines, where the browser supports them).
