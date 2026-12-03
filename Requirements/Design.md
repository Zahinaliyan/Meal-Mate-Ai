# Design System — MealMate AI

**Status:** MVP v1.0 · **Applies to:** all web UI · **Related:** PRD.md, Architecture.md

## 1. Design intent

MealMate AI should feel like a **warm, calm kitchen companion**: organic, friendly, and practical. The visual direction is sage green and cream surfaces, soft curved shapes, rounded cards, thin line icons, and appetizing food photography, with terracotta used only for primary actions.

Principles:
1. **Next action first.** One obvious primary action per screen.
2. **Expressive outside, calm inside.** Marketing pages may use large curved shapes and imagery. App screens (planner, shopping list, budget, tracker) use flat, high-density-friendly cards.
3. **AI is a helper, not the hero.** Label AI content ("AI suggested"), keep it editable, never use a robotic or neon look.
4. **Budget is always visible** where plans and lists are shown.
5. **Mobile first.** Design at 390 x 844, then scale up.
6. **Accessible by default.** WCAG 2.2 AA minimum.

## 2. Color tokens

| Token | Hex | Use |
|---|---|---|
| `cream-50` | `#FBF7F0` | Page background |
| `cream-100` | `#F5EEE1` | Cards, input backgrounds |
| `sage-100` | `#DCE5D8` | Section bands, subtle surfaces |
| `sage-200` | `#C5D3BF` | Borders, dividers, progress track |
| `sage-400` | `#8FA88A` | Icons, decorative shapes |
| `sage-600` | `#5E7D5A` | Secondary accents |
| `forest-700` | `#3F5B3E` | Secondary buttons, links |
| `forest-900` | `#24352A` | Primary text, headings |
| `terracotta-500` | `#E27A47` | Primary button background (with dark text) |
| `terracotta-600` | `#B8531F` | Primary button hover; white-text variant |
| `success` | `#3F7D4E` | Within budget, success |
| `warning` | `#C98A1B` | Near budget |
| `danger` | `#B3382C` | Over budget, errors |
| `muted` | `#5C6B5F` | Secondary text |

Note: the hex values are estimated from the reference mood board and may be tuned, but contrast rules below must still pass.

### Verified contrast ratios

| Pair | Ratio | Rule |
|---|---|---|
| forest-900 on cream-50 | 12.2:1 | Body text OK |
| forest-900 on sage-100 | 10.0:1 | Text on bands OK |
| forest-700 on sage-100 | 5.9:1 | OK |
| muted on cream-50 | 5.3:1 | Secondary text OK |
| white on forest-700 | 7.6:1 | Secondary button OK |
| forest-900 on terracotta-500 | 4.4:1 | Large/bold text only (button labels 16px+ semibold) |
| white on terracotta-600 | 4.9:1 | OK for any size |
| white on terracotta-500 | 3.0:1 | **Do not use** |

Rules:
- Primary button: `terracotta-500` background with `forest-900` bold label, or `terracotta-600` with white label.
- Never rely on color alone for budget status; pair with icon and text.
- Re-check contrast whenever tokens change.

## 3. Typography

| Role | Font | Size / line height | Weight |
|---|---|---|---|
| Display (landing hero) | Nunito | 40 / 44 (mobile), 56 / 60 (desktop) | 800 |
| H1 | Nunito | 32 / 38 | 700 |
| H2 | Nunito | 24 / 30 | 700 |
| H3 | Nunito | 20 / 26 | 700 |
| Body | Inter | 16 / 24 | 400 |
| Body small | Inter | 14 / 20 | 400 |
| Caption / badge | Inter | 12 / 16 | 500 |
| Button | Inter | 16 / 24 | 600 |

- Minimum body size: 16px on mobile.
- Maximum line length: about 70 characters.
- Use `next/font` to self-host fonts; support Latin and Cyrillic subsets if internationalization is planned.

## 4. Spacing, radius, elevation

- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64.
- Page padding: 16 (mobile), 24 (tablet), 32+ (desktop). Max content width 1120px.
- Radius: `sm` 12px, `card` 24px, `section` 40px, `pill` 999px.
- Shadows: `soft` = `0 8px 24px rgba(36,53,42,0.10)`; `lift` = `0 12px 32px rgba(36,53,42,0.14)`.
- Borders: 1px `sage-200`.

## 5. Tailwind configuration

```ts
// tailwind.config.ts (extend)
extend: {
  colors: {
    cream: { 50: '#FBF7F0', 100: '#F5EEE1' },
    sage: { 100: '#DCE5D8', 200: '#C5D3BF', 400: '#8FA88A', 600: '#5E7D5A' },
    forest: { 700: '#3F5B3E', 900: '#24352A' },
    terracotta: { 500: '#E27A47', 600: '#B8531F' },
    success: '#3F7D4E',
    warning: '#C98A1B',
    danger: '#B3382C',
    muted: '#5C6B5F',
  },
  borderRadius: { card: '24px', section: '40px' },
  boxShadow: {
    soft: '0 8px 24px rgba(36,53,42,0.10)',
    lift: '0 12px 32px rgba(36,53,42,0.14)',
  },
  fontFamily: {
    display: ['var(--font-nunito)', 'sans-serif'],
    body: ['var(--font-inter)', 'sans-serif'],
  },
}
```

## 6. Components

| Component | Specification |
|---|---|
| Button / primary | Pill, 48px min height, terracotta, one per screen section |
| Button / secondary | Pill, forest-700 background, white label |
| Button / ghost | Transparent, forest-700 text, sage-200 border |
| Input | 48px height, cream-100 fill, sage-200 border, 2px forest-700 focus ring |
| Card | cream-100 or white, radius card, soft shadow, 16-24px padding |
| SectionBand | sage-100 background, curved top edge (marketing pages only) |
| RecipeCard | Image (4:3), title, time, cost per serving, "+" add button (44px) |
| MealCard | Image, title, meal type, servings, time, cost, badges, Swap / Remove / View |
| BenefitItem | 32px line icon (Lucide, 1.5px stroke), title, one-line description |
| Badge | Pill, 12px text. Variants: "AI suggested", "Pantry", tag, status |
| BudgetProgress | Track sage-200, fill by status color, label with amounts and status text |
| ShoppingItem | 44px checkbox, name, quantity and unit, price, aisle label |
| BottomTabBar | Home, Planner, Recipes, List, Profile; 56px high; active = forest-700 + label |
| BottomSheet | For filters, meal swap, AI assistant; drag handle, close button |
| Toast | Top of screen, auto-dismiss 5s, never for errors needing action |
| EmptyState | Icon, one sentence, one primary action |
| Skeleton | Cream-100 blocks with subtle shimmer; respect reduced motion |

## 7. Layout patterns

### Landing page (marketing)
1. Sticky nav: logo, links, one primary CTA.
2. Hero: headline, subheadline, "Plan my week" CTA, rounded food photo.
3. Four benefits row: weekly plans, shopping list, budget, AI cooking help.
4. "Popular this week": sage band with three circular recipe photos and cost per serving.
5. Recommended recipes: cards with "+" add button.
6. "Learn to cook with AI": assistant preview.
7. Newsletter and footer.

### App screens
- Cream background, flat cards, no decorative blobs.
- Sticky bottom bar for primary actions on plan review and shopping list.
- Budget summary pinned at top of planner and shopping list.
- Desktop: left navigation rail replaces bottom tabs; content max width 1120px.

## 8. Imagery and icons

- Real, licensed or owned food photography: bright, natural light, overhead or 45-degree angle, warm tones, consistent crop ratios (4:3 cards, 1:1 circles, 16:9 hero).
- Never use unlicensed images or copy photos from third-party designs.
- Do not use AI-generated food images that misrepresent a recipe; if used, label them.
- Placeholder for development: sage-100 box with image icon.
- Icons: Lucide, 1.5px stroke, 24px default, forest-700.
- Decorative botanical shapes only on marketing pages, `aria-hidden`.

## 9. AI-specific UI rules

- AI-generated meals and recipes show an **"AI suggested"** badge.
- AI never changes saved data silently: show a diff with **Apply change** and **Keep original**.
- Cooking assistant lives in a bottom sheet on mobile and a side panel on desktop.
- Always show: "AI suggestions may contain errors. Check food safety and allergens."
- Nutrition and cost values display an "Estimate" label.
- Loading: progress with status text and a Cancel option.
- Failure: friendly message, Try again, and Build manually fallback.

## 10. Required UI states

Every data-driven screen must define:
- Loading (skeleton)
- Empty (explanation plus one action)
- Error (plain language plus retry)
- Success (confirmation)
- Permission denied
- Offline / slow connection
- Over-budget (warning, never blocking)
- "No price data" shown distinctly from "$0"

## 11. Motion

- Durations: 150ms (micro), 250ms (sheets, modals).
- Easing: ease-out for entering, ease-in for exiting.
- Respect `prefers-reduced-motion`: disable parallax, shimmer, and large transitions.
- No auto-playing video or looping decorative animation.

## 12. Accessibility checklist

- WCAG 2.2 AA contrast for text and UI components.
- Visible 2px focus ring on all interactive elements.
- Tap targets at least 44 x 44px.
- Semantic HTML landmarks, labeled form fields, associated error messages.
- Alt text for meaningful images; decorative images use empty alt.
- Status shown by text and icon, not color alone.
- Full keyboard support, including bottom sheets (focus trap, Escape closes).
- Support 200% text zoom without loss of content.

## 13. Responsive breakpoints

| Name | Width | Behavior |
|---|---|---|
| Base | 0-639 | Single column, bottom tab bar |
| `sm` | 640 | Two-column recipe grid |
| `md` | 768 | Side-by-side hero, wider cards |
| `lg` | 1024 | Left nav rail, three-column grids |
| `xl` | 1280 | Max content width 1120px, centered |

## 14. Implementation rules for Claude Code

1. Use only tokens from this file; do not hard-code colors or font sizes.
2. Build shared components in `src/components/ui` before page-specific UI.
3. Keep marketing decoration out of app screens.
4. Run contrast and accessibility checks (axe or Playwright) on every new screen.
5. Add a visual regression or screenshot test for landing, planner, shopping list, and budget.
6. If a design conflict arises, accessibility and clarity win over style.

## 15. Out of scope for MVP

Dark mode, user themes, custom illustrations, animated mascots, recipe-sharing and community UI, and desktop-only layouts.
