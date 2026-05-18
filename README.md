# Enterprise Application Landscape Radar

An interactive radar chart for mapping enterprise applications by team and capability dimension.

## Running locally

The app fetches `data.json` at runtime, so it must be served over HTTP rather than opened as a file.

```bash
npm run serve
# or
python3 -m http.server
```

Then open `http://localhost:3000` (npm) or `http://localhost:8000` (Python) in your browser.

## Quarterly data pipeline

Each quarter, collect new responses via Microsoft Forms and merge them into `data.json` using the included script.

### 1. Set up the script (one time)

```bash
npm install
```

### 2. Configure your Microsoft Forms questions

The form questions must be titled exactly as shown below so the script can find the right columns in the export. Edit `COLUMN_MAP` at the top of `scripts/merge-forms.js` if you use different titles.

| Form question title  | Field in data.json          | Input type              |
|----------------------|-----------------------------|-------------------------|
| App Name             | `name`                      | Short text              |
| Domain               | `domain`                    | Short text (e.g. `salesforce.com`) |
| Team                 | `placements[].team`         | Dropdown (match `config.teams`) |
| Capability Dimension | `placements[].dimension`    | Dropdown (match `config.dimensions`) |
| Description          | `description`               | Long text               |
| Tags                 | `tags`                      | Short text, comma-separated |

Each app appears **once** in `data.json` with a `placements` array listing every `{ team, dimension }` pair it belongs to. The form can have multiple rows for the same app name (one per team) — the merge script collapses them automatically.

> **Tip:** Use Dropdown/Choice fields for Team and Capability Dimension so values always match what's already in `data.json`.

### 3. Export responses from Microsoft Forms

In Microsoft Forms → **Responses** tab → **Open in Excel** → save the file locally (e.g. `responses-q3-2026.xlsx`).

### 4. Run the merge

```bash
npm run merge -- responses-q3-2026.xlsx --quarter "Q3 2026"
```

The script will print a summary of what changed:

```
✓ Merged Q3 2026 responses into data.json

  Added (2)        Tableau, Jira
  Updated (3)      Workday, Salesforce, GitHub
  Unchanged (5)    SAP S/4HANA, Snowflake, ...

  ⚠  Not seen this quarter — review manually:
     • Coupa
     • DocuSign
```

Apps not submitted this quarter are flagged but never deleted automatically. Review them and remove manually from `data.json` if they are no longer in use.

Each app in `data.json` carries a `lastSeen` field (e.g. `"Q3 2026"`) so you can track when it was last confirmed active.

## Customizing the data

Edit `data.json` directly to add, update, or remove applications, or use the **Load JSON** button in the app to paste a new configuration without touching the file.
