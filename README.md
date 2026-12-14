# Browser Chess

A client-side chess interface built with HTML, CSS and JavaScript. It uses a chess rules library (`Chess`) and Wikimedia-hosted piece images.

## Features

- Drag-and-drop and click-to-move board controls.
- Move history, board orientation switching and reset.
- Promotion dialog and separate 10-minute clocks.

## Run locally

```bash
git clone https://github.com/anujmaurya2024/chess.git
cd chess
```

Open `index.html` in a browser or serve the folder with a local static server, for example:

```bash
python -m http.server 8000
```

Open http://localhost:8000. Internet access may be required for externally hosted dependencies and assets.

## Files

- `index.html` — interface and library loading
- `style.css` — board and page styling
- `script.js` — game state, UI events and clocks

This is a local browser game; online multiplayer and AI opponents are not documented features. See the linked Wikimedia Commons assets for individual image attribution and license information.
