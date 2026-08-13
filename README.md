# Threadlight

Threadlight is an original adaptive constellation-weaving puzzle game designed and developed by Jannatun Nur Mim. Players read an elemental sequence, trace a continuous path through a five-by-five star-grid and protect three limited sparks while a private on-device neural guide adjusts the next challenge.

## Live website

[Play Threadlight on GitHub Pages](https://mim242-40-002-dot.github.io/threadlight-game/)

## Source repository

[View the public GitHub repository](https://github.com/mim242-40-002-dot/threadlight-game)

## Core features

- Procedurally generated puzzles with a guaranteed solution path
- TensorFlow.js neural model that predicts Guided, Balanced or Expert difficulty from play signals
- Explainable inputs: accuracy, pace, mistakes, undo use and requested hints
- Strategic hint search that finds a viable continuation from the player's current route
- Five shape-coded elements, including a Prism wildcard
- Score, streak, round, spark and device-local best-score systems
- Mouse, touch and complete arrow-key navigation
- Optional Web Audio feedback with no external media dependency
- Responsive layout, visible focus states and reduced-motion support
- Transparent local-only data use with no account, API key or server submission

## How to play

Read the target sequence from left to right. Select any star matching the first element, then continue only through edge-adjacent stars that match the next element. A Prism matches any required element. Wrong choices use one of three sparks; completing a thread earns a round bonus.

## AI model

The Oracle is a compact `4 → 8 → 3` TensorFlow.js classifier trained in the browser on a small synthetic calibration set. Four normalized play signals feed an eight-unit hidden layer; the three outputs represent Guided, Balanced and Expert profiles. The model does not generate text, upload gameplay or require a paid inference service. If TensorFlow.js cannot load, a deterministic local estimator preserves adaptive behavior and the game remains playable.

TensorFlow.js was chosen instead of a hosted “free API” because GitHub Pages cannot safely hide third-party secrets. Client-side inference is genuinely free to run, privacy-preserving and appropriate to this puzzle.

## Technology

Semantic HTML5, modern CSS, vanilla JavaScript and TensorFlow.js 4.22.0. No framework, package installation, account or API key is required.

## Documentation

- [Project overview](docs/project-overview.md)
- [Architecture](docs/architecture.md)
- [User flow](docs/user-flow.md)
- [Testing evidence](docs/testing.md)
- [Asset credits](docs/asset-credits.md)

## Local use

Open `index.html` directly or serve this repository with any static web server.

## Author

Jannatun Nur Mim  
Student ID: 242-40-002  
Department of Multimedia & Creative Technology  
Daffodil International University
