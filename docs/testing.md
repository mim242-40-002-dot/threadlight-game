# Testing evidence

## Automated checks

- Static repository audit: passed required metadata, landmarks, duplicate-ID, anchor, local-asset, documentation and JavaScript syntax checks.
- Browser console: no warnings or errors during the tested game paths.
- Local assets: favicon and social preview loaded without errors.

## Interaction checks

- Correct first and subsequent node selection
- Non-adjacent, repeated and incorrect selection penalties
- Undo and new-thread controls
- Prism wildcard behavior
- Success, failure, retry and next-round dialogs
- Score, spark, round and best-score updates
- Sound opt-in and result copy control
- Mobile navigation, focus visibility and Escape behavior
- Arrow-key board navigation and Enter/Space activation
- Neural profile prediction, strategic hint search and AI pause/resume
- Guided-mode sequence and wildcard adaptation after repeated mistakes
- TensorFlow.js failure fallback with the core game remaining available

## Responsive targets

Tested at 390x844, 768x1024, 1366x768, 1440x900 and 1920x1080. Every size rendered 25 interactive nodes, the Oracle panel and zero horizontal overflow. At 390px the navigation collapsed correctly and the board remained touch-friendly; wider layouts preserved the full navigation and adaptive model explanation.

## Browser scope

Chromium-based local testing passed the following exercised paths:

- Generated and completed a valid six-star route; all five connection lines rendered and the success dialog opened.
- Advanced to round two and verified a seven-element sequence with a Prism wildcard.
- Exercised undo, score adjustment, two mistake reasons, spark loss, solution reveal, retry and same-round reset.
- Confirmed arrow-key focus movement, mobile-menu state, instruction-dialog Escape close and focus return.
- Verified result dialog state, device-local best-score handling and no broken image resources.

Lighthouse, Firefox and WebKit results are not claimed because they were not executed in the available environment.
