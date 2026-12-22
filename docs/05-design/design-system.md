# BitePilot design system proposal

This evolves source-observed BitePilot styling. Values below are starter tokens mapped from existing literals and should be checked against owner-approved screenshots before a visual rollout.

## Principles

Warm, direct, optimistic and locally grounded; prioritize order readability under time pressure; use green as a brand/action cue, not the only state signal; make summaries show their evidence; preserve the recognizable receipt and welcoming storefront.

## Semantic tokens

| Token | Proposed value | Source mapping and use |
|---|---|---|
| `--color-brand-primary` | `#29bd00` | Existing primary action/brand green |
| `--color-brand-primary-hover` | `#1e9600` | Existing welcome dark green; confirm hover contrast |
| `--color-brand-accent` | `#00e06c` | Existing welcome gradient accent |
| `--color-page` | `#f3f4f6` | Existing welcome page background |
| `--color-surface` | `#ffffff` | Existing cards/receipt/modal |
| `--color-surface-muted` | `#f9f9f9` | Existing list/card surfaces |
| `--color-text-primary` | `#222222` | Existing welcome/header text |
| `--color-text-secondary` | `#555555` | Existing muted body text |
| `--color-border-subtle` | `#dddddd` | Existing sidebar/field border |
| `--color-success` | `#2c7a4b` | Existing dark green manager status |
| `--color-warning` | `#f0a500` | Existing stock warning usage; verify contrast |
| `--color-danger` | `#e63946` | Existing stock error usage |
| `--color-focus` | `#007aff` | Existing review focus/accent; confirm brand harmony |

## Type, layout and component rules

- Base font: system stack currently used by `src/index.css`; use one shared semantic type scale: 12/14/16/20/24/32px with body 16px and line-height 1.45–1.6. Keep larger hero type on welcome only.
- Spacing: 4px base scale; use 4, 8, 12, 16, 24, 32, 48. Normalize current ad hoc margins gradually.
- Radius: 6px compact controls, 10px cards, 16px modal/hero; preserve larger rounded welcome treatment.
- Elevation: minimal border for dense manager and kitchen cards; soft shadow for overlay/modal and storefront feature cards. Do not use shadow as sole focus indicator.
- Breakpoints: keep current 480/768/1024 breakpoints until device testing; design fluid layout and keyboard focus before changing breakpoints.
- Buttons/forms: one primary action per view; visible disabled/loading state; errors inline and programmatically associated. Touch targets at least 44px where practical.
- Charts: plain-text summary and accessible table or list accompany every chart; labels state period and currency; avoid color-only legend.
- Motion: honor `prefers-reduced-motion`; sound can be muted and cannot encode status alone.
- Receipt print: black text/white background, hide controls, avoid clipped rows, use fixed issued values; verify browser print margins/thermal widths with actual devices.

## Incremental CSS token adoption

Add tokens at app root and migrate only a component when it is otherwise touched. Keep legacy selectors working; avoid global reset or wholesale CSS rewrite. Add visual regression screenshots for welcome, menu, kitchen, manager and receipt before changing shared tokens.

## CSS starter

```css
:root {
  --color-brand-primary: #29bd00;
  --color-brand-primary-hover: #1e9600;
  --color-brand-accent: #00e06c;
  --color-page: #f3f4f6;
  --color-surface: #ffffff;
  --color-surface-muted: #f9f9f9;
  --color-text-primary: #222222;
  --color-text-secondary: #555555;
  --color-border-subtle: #dddddd;
  --color-success: #2c7a4b;
  --color-warning: #f0a500;
  --color-danger: #e63946;
  --color-focus: #007aff;
  --radius-control: 6px;
  --radius-card: 10px;
  --radius-overlay: 16px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
}
```

These are proposed semantic aliases, not a mandate to replace a screen's existing CSS in one pass.
