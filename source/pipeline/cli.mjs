#!/usr/bin/env node
// Usage: node pipeline/cli.mjs <build|ingest|export|status|reset|snapshot|restore|watch>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadStore, saveStore, ingestBatch, runStatus } from './store.mjs';
import { exportAll, diffSnapshots } from './export.mjs';
import { runWatch } from './watch.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CUTOFF_R01 = '2026-12-01T07:00:00-05:00';
const CUTOFF_R02 = '2026-12-01T11:30:00-05:00';
const CUTOFF = process.env.PCI_CUTOFF || CUTOFF_R02;
const args = process.argv.slice(2); const cmd = args.shift();
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const storeDir = path.resolve(opt('--store', path.join(ROOT, 'data/store')));
const outDir = path.resolve(opt('--out', path.join(ROOT, 'data/export')));
const appDir = opt('--app', path.join(ROOT, 'app'));
const now = opt('--now', null); const fail = opt('--fail', null);
const batches = () => args.length ? args.map(a => path.resolve(a)) : fs.readdirSync(path.join(ROOT, 'data/batches')).filter(f => f.endsWith('.json')).sort().map(f => path.join(ROOT, 'data/batches', f));

function etLabel(iso) {
  return new Intl.DateTimeFormat('zh-CN', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso)) + ' ET';
}
function r01Events() {
  const f = path.join(ROOT, 'data/snapshots/snapshot_2026-12-01T0700ET.json');
  if (!fs.existsSync(f)) return [];
  return JSON.parse(fs.readFileSync(f, 'utf8')).events || [];
}
function extras(st, cutoff) {
  const published = now || new Date().toISOString();
  const watchFile = path.join(ROOT, 'data/watch_cache/watch_log.json');
  const watch = fs.existsSync(watchFile) ? JSON.parse(fs.readFileSync(watchFile, 'utf8')) : null;
  const data = null;
  const pubEvents = Object.values(st.events).map(e => {
    const { _hash, _first_seen_run, _first_seen_at, _appended, ...rest } = e;
    return { ...rest, first_seen_run: _first_seen_run, first_seen_at: _first_seen_at };
  });
  const diff = diffSnapshots(r01Events(), pubEvents);
  diff.previous_cutoff = CUTOFF_R01;
  diff.current_cutoff = cutoff;
  return {
    prompt_version: 'R02 v1.0',
    cutoff_label: cutoff === CUTOFF_R01 ? '2026-12-01 07:00 ET（America/New_York）' : '2026-12-01 11:30 ET（America/New_York）',
    publish: {
      published_at: published,
      published_at_label: etLabel(published),
      last_full_check_label: cutoff === CUTOFF_R02 ? '2026-12-01 11:30 ET（R02 验收快照）' : '2026-12-01 07:00 ET（R01 快照）',
      gap_ranges: 'Commercial/PBM 与 Exchange 仍未覆盖；州 Medicaid 仍仅 6 州；UHC 12 月公告因无法证明 11:30 前已公开而排除；CMS press-releases 子页 404'
    },
    snapshot_diff: diff,
    watch,
    token_usage: watch && watch.token_usage,
    snapshot_dir: path.join(ROOT, 'data/snapshots')
  };
}
function ingest(files) {
  const st = loadStore(storeDir);
  for (const f of files) {
    const r = ingestBatch(st, JSON.parse(fs.readFileSync(f, 'utf8')), { now: now || new Date().toISOString(), failItemIds: new Set(fail ? fail.split(',') : []) });
    console.log(`${r.run_id} ${r.batch_id} → ${r.status}`, JSON.stringify(r.counts)); r.errors.forEach(e => console.log('  ✗', e.id, e.error));
  }
  saveStore(storeDir, st); return st;
}

if (cmd === 'reset') { fs.rmSync(path.join(storeDir, 'store.json'), { force: true }); console.log('store reset'); }
else if (cmd === 'ingest') { ingest(batches()); }
else if (cmd === 'export') { const st = loadStore(storeDir); exportAll(st, outDir, appDir, CUTOFF, extras(st, CUTOFF)); console.log('exported →', outDir); }
else if (cmd === 'build') { const st = ingest(batches()); exportAll(st, outDir, appDir, CUTOFF, extras(st, CUTOFF)); console.log('exported →', outDir); }
else if (cmd === 'status') { console.log(JSON.stringify(runStatus(loadStore(storeDir)), null, 2)); }
else if (cmd === 'snapshot') {
  const name = opt('--name', 'snapshot_2026-12-01T1130ET');
  const st = loadStore(storeDir);
  const dir = path.join(ROOT, 'data/snapshots'); fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(path.join(storeDir, 'store.json'), path.join(dir, name + '.store.json'));
  const extra = extras(st, CUTOFF); extra.snapshot_name = name;
  exportAll(st, outDir, appDir, CUTOFF, extra);
  console.log('snapshot saved', name);
}
else if (cmd === 'restore') {
  const src = opt('--from', path.join(ROOT, 'data/snapshots/snapshot_2026-12-01T0700ET.store.json'));
  if (!fs.existsSync(src)) { console.error('missing', src); process.exit(1); }
  fs.mkdirSync(storeDir, { recursive: true });
  fs.copyFileSync(src, path.join(storeDir, 'store.json'));
  console.log('restored store from', src);
}
else if (cmd === 'watch') {
  const baseline = opt('--baseline', path.join(ROOT, 'data/watch_cache/last_manifest.json'));
  const m = runWatch({ baseline, cutoff_note: opt('--note', null) });
  console.log(JSON.stringify({ ran_at_et: m.ran_at_et, counts: m.counts, token_usage: m.token_usage }, null, 2));
}
else { console.log('commands: build | ingest | export | status | reset | snapshot | restore | watch'); process.exit(cmd ? 1 : 0); }
