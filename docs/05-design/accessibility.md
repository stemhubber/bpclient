# Accessibility requirements

This is a release checklist for retaining BitePilot's visual language while making busy, touch-first workflows usable with assistive technology.

- Use semantic headings, landmarks, labels and buttons; clickable text is not a button. Every icon-only control has an accessible name.
- Keep keyboard focus visible and in logical order; dialogs trap focus, close predictably and return focus to the opener.
- Pair color and sounds with text/icon/state labels. Kitchen state, warnings and success must remain understandable when color or audio is unavailable.
- Validate text, controls, green actions and status backgrounds for WCAG 2.2 AA contrast against actual token combinations; exact contrast audit not performed yet.
- Announce order arrival/status changes politely to screen readers without repeatedly interrupting; provide mute and reduced-motion settings.
- Respect `prefers-reduced-motion`; do not use animation as the only transition/status clue.
- Make menu/receipt tables reflow or scroll accessibly; do not crop order identifiers; support zoom.
- Every chart has a textual summary and data table/list. State currency, date range and definitions in text.
- Forms state required fields, errors and save progress programmatically; do not rely on placeholder text alone.
- Test key paths with keyboard, NVDA/VoiceOver or equivalent and at mobile zoom before pilot.
