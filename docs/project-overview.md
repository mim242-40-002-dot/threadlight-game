# Project overview

## Concept

Threadlight is a spatial pattern game that reverses the usual memory-game structure. The sequence is always visible; the route is hidden among convincing decoys. Players must combine symbol recognition, adjacency planning and risk management to weave one continuous constellation.

The adaptive edition adds the Oracle, a small explainable neural classifier that observes only play behavior and chooses the next round's challenge profile. It makes the puzzle more welcoming after difficulty and more demanding after confident play without requiring an account or remote AI service.

## Audience

The game is intended for students and casual puzzle players who want a short, calming challenge that works on desktop and mobile without an account or download.

## Objectives

- Deliver a distinctive game loop that is understandable within one minute.
- Generate replayable puzzles while guaranteeing at least one valid path.
- Support mouse, touch, arrow keys, Enter and Space.
- Avoid colour-only meaning by pairing every element with a word and symbol.
- Keep the experience honest: local best-score storage and on-device AI are disclosed and no play data is transmitted.

## Game rules

Each round displays an adaptive target sequence of five to eleven elements above a five-by-five board. The player may begin on any matching node and must then move through edge-adjacent nodes. A Prism acts as a wildcard. A wrong, repeated or non-adjacent selection costs one spark. Three lost sparks end the attempt; the Oracle then selects Guided, Balanced or Expert settings for the next weave.
