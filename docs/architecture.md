# Architecture

Threadlight is a dependency-free static application served from the repository root.

## Structure

- `index.html` contains semantic content, landmarks, controls and dialogs.
- `css/style.css` provides design tokens, layouts, game states, breakpoints, focus treatment and reduced-motion rules.
- `js/game.js` owns generation, validation, scoring, keyboard navigation, optional sound and local best-score state.
- `assets/` contains the favicon, social preview and verified screenshots.
- `docs/` contains project, architecture, flow, testing and asset records.

## Game state

The JavaScript state object stores the board, guaranteed solution path, target sequence, selected nodes, score, best score, round, remaining sparks, streak and interface locks. Only the best score is written to `localStorage`; all puzzle state remains in memory.

## Puzzle generation

The generator creates a self-avoiding orthogonal walk, assigns a target element to each step, places those elements on the board and fills all remaining cells with decoys. Later rounds substitute a guaranteed-path element with a Prism wildcard and may add a decoy Prism. The player is never shown the stored path.

## Progressive enhancement

All core instructions and project information remain readable without JavaScript. The game board, score state, dialogs, Web Audio and mobile menu are client-side enhancements.
