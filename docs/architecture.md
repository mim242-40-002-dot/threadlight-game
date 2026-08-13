# Architecture

Threadlight is a static application served from the repository root. Its only external runtime library is TensorFlow.js 4.22.0, loaded from jsDelivr for private in-browser model training and inference.

## Structure

- `index.html` contains semantic content, landmarks, controls and dialogs.
- `css/style.css` provides design tokens, layouts, game states, breakpoints, focus treatment and reduced-motion rules.
- `js/game.js` owns generation, validation, scoring, keyboard navigation, optional sound and local best-score state.
- `js/ai-guide.js` owns neural-model training, player-signal inference, adaptive profiles and the explainable Oracle interface.
- `assets/` contains the favicon, social preview and verified screenshots.
- `docs/` contains project, architecture, flow, testing and asset records.

## Game state

The JavaScript state object stores the board, guaranteed solution path, target sequence, selected nodes, score, best score, round, remaining sparks, streak, current AI profile and round metrics. Only the best score is written to `localStorage`; puzzle and model inputs remain in memory and are never transmitted.

## Puzzle generation

The generator creates a self-avoiding orthogonal walk, assigns a target element to each step, places those elements on the board and fills all remaining cells with decoys. Guided, Balanced and Expert profiles control pattern length, guaranteed Prism count and score multiplier. The player is never shown the stored path.

## Progressive enhancement

All core instructions and project information remain readable without JavaScript. The game board, score state, dialogs, Web Audio and mobile menu are client-side enhancements.
