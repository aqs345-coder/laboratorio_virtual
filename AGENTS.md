# AGENTS.md

## Project Overview
VectorMind is an educational HTML5 game about vector addition. Simple vanilla JS project with no build system.

## Running the App
- Open `index.html` directly in a browser, or serve via any static server (e.g., `python -m http.server`)
- Uses ES modules - ensure the browser supports module loading

## Key Files
- `index.html` - Entry point, loads `js/main.js`
- `js/main.js` - Initializes GameController, CanvasManager, UIManager
- `js/Game.js` - Core game logic
- `js/Canvas.js` - Canvas rendering
- `js/Vector.js` - Vector math utilities

## Architecture
Three main modules:
- **GameController** (`js/Game.js`): Handles game state, levels, scoring
- **CanvasManager** (`js/Canvas.js`): Vector drawing and interactions
- **UIManager** (`js/UI.js`): DOM interactions and UI updates

## No Build/Test Commands
This is a vanilla JS project with no build tools, tests, or linting.
