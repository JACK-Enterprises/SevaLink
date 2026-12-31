---
name: LabourSathi
colors:
  ink: "#0a0f1f"
  ink-muted: "#4a5170"
  ground: "#f3f5fb"
  surface: "#ffffff"
  primary: "#f5b301"
  primary-pressed: "#dfa200"
  wash: "#fff2c7"
  sky: "#dbe4ff"
  royal: "#1f43b8"
  navy: "#0b1a5c"
  gold: "#ffc933"
  good: "#14603a"
  bad: "#9b0f2e"
  divider: "#cbd0e2"
typography:
  family: Inter, with Nirmala UI and Noto Sans for Telugu, Tamil and Hindi
  body: { size: 16px, weight: 400, lineHeight: 1.5, tracking: -0.01em }
rounded:
  control: 20px
  card: 28px
  pill: 9999px
---

# LabourSathi design system

Royal blue (navy) with gold and white, as the partner requirements ask. The outline style (2px borders, pill buttons, large radii) is kept from the earlier design. Tokens live in `app/globals.css`; shared parts in `components/ui.tsx`.

## Rules

- **Outline is elevation.** Every card, button, input and tile has a 2px dark border. No shadows, no blur.
- **One action colour.** Gold is the only primary button fill. Secondary buttons are white with a border.
- **Fills are decoration, not actions.** Sky, royal and navy colour tiles and bands. Text on royal and navy is white (gold for large headings).
- **Shapes.** Buttons and chips are pills. Cards are 28px.
- **Type.** Inter; headings are 800.
- **Status.** Always a word plus a colour: green for good, dark red for bad, sky for waiting.
- **Longer languages.** Tamil and Telugu run much longer than English. Buttons, tabs and pills must wrap, not clip: use `min-h-*` rather than a fixed height.

## Layout

- Landing: full-bleed bands, content capped at 1200px.
- Phone screens: light background, stacked cards, bottom tab bar with a gold pill on the current tab.
- Desktop: navigation bar; admin uses a left sidebar, and on phones a bottom bar with a More button.

## Signature

The 6-digit completion code: white outlined tiles on a dark blue card, arriving one digit at a time (not animated for reduced motion).

## Plain words

Write for someone who has never used a booking app. Short sentences, one action at a time, everyday words ("first half", not "advance"). Every job screen starts with the "what to do now" card (`components/status-guide.tsx`): step number, one title, one instruction, a Listen button and a link to `/help`. New screen text goes through `t()` and needs Telugu, Tamil and Hindi entries in `lib/words/`. Admin screens are English only.

## Scroll motion

`components/reveal.tsx` brings blocks in as they scroll into view: tiles pop, numbered steps slide from alternate sides, lists rise. Content is visible without JavaScript and nothing is hidden for people who ask for reduced motion. The landing and help pages show a progress bar, and the hero phone straightens as you scroll (CSS scroll timelines, where the browser supports them).
