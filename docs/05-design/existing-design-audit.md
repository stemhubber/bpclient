# Existing design audit

## Observed brand and visual language

- Brand uses BitePilot wordmark/icon and a prominent bright green: `#29bd00`; deeper green `#1e9600`; welcome gradient blends `#29bd00`, `#00e06c`, `#00e05d` (`src/main/styles/WelcomePage.css`). Green also appears in buttons, focus and status accents.
- Core surfaces are white/light gray, neutral text (`#222`, `#333`, `#555`) and subtle gray borders. Some panels use green-tinted success backgrounds.
- Type is mostly system UI/Segoe UI with platform fallbacks. No bundled font family was found in inspected CSS.
- Cards have rounded corners (roughly 8–16px), soft shadows and generous spacing. Welcome page uses larger cards/rounded hero treatment; manager is a narrow left sidebar with a large content area.
- Receipt is designed as a centered paper-like document with print rules and hidden action links. Kitchen/order admin uses status-grouped cards, confirmation modal, motion and optional sounds.
- Responsive CSS includes several 480/640/768/1024 breakpoints and a compact mobile sidebar. Actual layout behavior has not been viewed in a browser.
- No light/dark theme toggle or systematic dark theme was found. A dark auth wrapper exists as a separate visual treatment; it should not be mistaken for a product-wide theme.

## Inconsistencies and accessibility gaps

Colors/fonts/radii are repeated literals across many CSS files. Welcome/auth/manager screens use slightly different green shades and control styles. The CRA starter `App.css` still contains starter theme values. Status meaning sometimes depends on color and audio. Focus, keyboard, labels, reduced motion, contrast and chart alternatives are not consistently specified. Data cards and text may need compact states for smaller devices.

## Evidence limits

Audit is from CSS/JSX source only; browser screenshots, contrast measurements, screen-reader tests, printer output and actual target-device layout were not captured. The palette values above are exact literals found in source, not a complete measured design token set. Before final design sign-off, capture owner-approved screenshots from the live/current app and compare display and print output.
