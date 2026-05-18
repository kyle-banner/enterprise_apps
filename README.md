# Enterprise Application Landscape Radar

An interactive radar chart for mapping enterprise applications by team and capability dimension.

## Running locally

The app fetches `data.json` at runtime, so it must be served over HTTP rather than opened as a file.

**Option 1 — Node (npx):**
```bash
npx serve .
```

**Option 2 — Python:**
```bash
python3 -m http.server
```

Then open `http://localhost:3000` (npx serve) or `http://localhost:8000` (Python) in your browser.

## Customizing the data

Edit `data.json` to add or modify applications and teams, or use the **Load JSON** button in the app to paste a new configuration without touching the file.
