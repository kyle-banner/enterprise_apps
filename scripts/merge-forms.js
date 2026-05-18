#!/usr/bin/env node
/**
 * Merges a Microsoft Forms Excel export into data.json.
 *
 * Each app appears once in data.json with a `placements` array of { team, dimension }
 * pairs. The form can have multiple rows for the same app (one per team), which are
 * collapsed into a single app entry.
 *
 * Usage:
 *   node scripts/merge-forms.js <responses.xlsx> [--quarter "Q3 2026"]
 *
 * Microsoft Forms question titles must match the values in COLUMN_MAP below.
 */

const fs   = require('fs');
const path = require('path');
const XLSX = require('xlsx');

// ── Configure these to match your Microsoft Forms question titles ──────────
const COLUMN_MAP = {
  name:        'App Name',
  domain:      'Domain',
  team:        'Team',
  dimension:   'Capability Dimension',
  description: 'Description',
  tags:        'Tags',
};
// ──────────────────────────────────────────────────────────────────────────

const DATA_PATH = path.resolve(__dirname, '../data.json');

function parseArgs() {
  const args    = process.argv.slice(2);
  const file    = args.find(a => !a.startsWith('--'));
  const qIdx    = args.indexOf('--quarter');
  const quarter = qIdx !== -1 ? args[qIdx + 1] : currentQuarter();
  if (!file) {
    console.error('Usage: node scripts/merge-forms.js <responses.xlsx> [--quarter "Q3 2026"]');
    process.exit(1);
  }
  return { file: path.resolve(file), quarter };
}

function currentQuarter() {
  const d = new Date();
  return `Q${Math.ceil((d.getMonth() + 1) / 3)} ${d.getFullYear()}`;
}

function nextId(applications) {
  const nums = applications
    .map(a => parseInt((a.id || '').replace('app-', ''), 10))
    .filter(n => !isNaN(n));
  const next = nums.length ? Math.max(...nums) + 1 : 1;
  return `app-${String(next).padStart(3, '0')}`;
}

function norm(str) {
  return (str || '').trim().toLowerCase();
}

function parseTags(raw) {
  if (!raw) return [];
  return String(raw).split(/[,;]+/).map(t => t.trim()).filter(Boolean);
}

function stripDomain(raw) {
  return (raw || '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function readResponses(filePath) {
  const wb   = XLSX.readFile(filePath);
  const ws   = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });

  return rows
    .map(row => ({
      name:        (row[COLUMN_MAP.name]        || '').trim(),
      domain:      stripDomain(row[COLUMN_MAP.domain]),
      team:        (row[COLUMN_MAP.team]        || '').trim(),
      dimension:   (row[COLUMN_MAP.dimension]   || '').trim(),
      description: (row[COLUMN_MAP.description] || '').trim(),
      tags:        parseTags(row[COLUMN_MAP.tags]),
    }))
    .filter(r => r.name && r.team && r.dimension);
}

// Group form rows by app name, collapsing multiple team rows into one placements array.
function groupByApp(responses) {
  const groups = {};
  for (const r of responses) {
    const key = norm(r.name);
    if (!groups[key]) {
      groups[key] = { name: r.name, domain: r.domain, description: r.description, tags: r.tags, placements: [] };
    } else {
      // Use the most informative value for app-level fields
      if (r.domain)      groups[key].domain      = r.domain;
      if (r.description) groups[key].description = r.description;
      if (r.tags.length) groups[key].tags         = r.tags;
    }
    groups[key].placements.push({ team: r.team, dimension: r.dimension });
  }
  return groups;
}

function merge(data, responses, quarter) {
  const groups = groupByApp(responses);

  // Build lookup of existing apps by normalized name
  const byName = {};
  data.applications.forEach(app => { byName[norm(app.name)] = app; });

  // Track which (app, team) combos appeared this quarter
  const seenKeys = new Set();
  for (const [normName, g] of Object.entries(groups)) {
    g.placements.forEach(p => seenKeys.add(`${normName}||${norm(p.team)}`));
  }

  const stats = { added: [], updated: [], unchanged: [], notSeen: [] };

  for (const [normName, g] of Object.entries(groups)) {
    if (byName[normName]) {
      const app = byName[normName];

      const changed =
        app.domain      !== g.domain      ||
        app.description !== g.description ||
        JSON.stringify(app.tags) !== JSON.stringify(g.tags);

      // Upsert placements: match by team, update dimension if it changed
      const placementByTeam = {};
      (app.placements || []).forEach(p => { placementByTeam[norm(p.team)] = p; });

      g.placements.forEach(p => {
        const normTeam = norm(p.team);
        if (placementByTeam[normTeam]) {
          placementByTeam[normTeam].dimension = p.dimension;
        } else {
          app.placements.push({ team: p.team, dimension: p.dimension });
          placementByTeam[normTeam] = { team: p.team, dimension: p.dimension };
        }
      });

      Object.assign(app, { domain: g.domain, description: g.description, tags: g.tags, lastSeen: quarter });
      stats[changed ? 'updated' : 'unchanged'].push(app.name);
    } else {
      const newApp = {
        id:          nextId(data.applications),
        name:        g.name,
        domain:      g.domain,
        description: g.description,
        tags:        g.tags,
        lastSeen:    quarter,
        placements:  g.placements,
      };
      data.applications.push(newApp);
      byName[normName] = newApp;
      stats.added.push(newApp.name);
    }
  }

  // Flag placements (app + team) that weren't submitted this quarter
  data.applications.forEach(app => {
    const normName = norm(app.name);
    (app.placements || []).forEach(p => {
      if (!seenKeys.has(`${normName}||${norm(p.team)}`)) {
        stats.notSeen.push(`${app.name} @ ${p.team}`);
      }
    });
  });

  return stats;
}

function report(quarter, stats) {
  const line = (label, items) =>
    items.length ? `  ${label.padEnd(16)} ${items.join(', ')}` : null;

  console.log(`\n✓ Merged ${quarter} responses into data.json\n`);
  [
    line(`Added (${stats.added.length})`,       stats.added),
    line(`Updated (${stats.updated.length})`,   stats.updated),
    line(`Unchanged (${stats.unchanged.length})`, stats.unchanged),
  ].filter(Boolean).forEach(l => console.log(l));

  if (stats.notSeen.length) {
    console.log(`\n  ⚠  Not seen this quarter — review manually:`);
    stats.notSeen.forEach(n => console.log(`     • ${n}`));
  }
  console.log('');
}

function run() {
  const { file, quarter } = parseArgs();

  if (!fs.existsSync(file)) {
    console.error(`File not found: ${file}`);
    process.exit(1);
  }

  const data      = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const responses = readResponses(file);

  if (!responses.length) {
    console.error('No valid responses found. Check that COLUMN_MAP matches your form question titles.');
    process.exit(1);
  }

  const stats = merge(data, responses, quarter);
  fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2));
  report(quarter, stats);
}

run();
