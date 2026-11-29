import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * dsh-purge native-embedding parity gate (AC5).
 *
 * Sources of truth:
 *  - scripts/patch-registry.json: the ledger of landed patches (group +
 *    disposition + target per id);
 *  - scripts/.patches.json: the 82 plugin-side rows (anchors, nRepl);
 *  - scripts/.id-group-map.json: the complete id -> group split from the
 *    plan-doc table (docs/dsh-purge-native-embedding.md section 5).
 *
 * Checks:
 *  1. registry group counts sum to 82 and match the group map (G1=20
 *     G2=24 G3=7 G4=25 G5=6);
 *  2. .patches.json carries exactly 82 rows with unique ids;
 *  3. every registry row has a native disposition and target;
 *  4. the runtime tree holds zero residual strict old-anchor strings
 *     (the plugin-side patch must not still be required at runtime);
 *  5. report applied / pending / failed; exit 1 on any failure.
 *
 * Run: pnpm tsx scripts/verify-native-parity.ts
 */

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));
const RUNTIME_BASE = process.env.DSH_NATIVE_RUNTIME ?? 'D:/DSH/resources/app/dsh/node_modules/@deepseek-ai';
const EXPECTED_GROUPS: Record<string, number> = { G1: 20, G2: 24, G3: 7, G4: 25, G5: 6 };

type RegistryPatch = { id: number; name: string; group: string; disposition?: string; target?: string };
export type Registry = { schemaVersion: number; groups: { id: string; name: string; count: number }[]; patches: RegistryPatch[] };

export type PluginRow = { id: number; name: string; layer: string; strict?: boolean; skip?: boolean; firstPattern?: string | undefined };

export type NativeParityInput = {
  registry: Registry;
  pluginRows: PluginRow[];
  groupMap: Record<string, string>;
  runtimeBase: string | null;
  expectedGroups: Record<string, number>;
};

export function collectNativeParityViolations(input: NativeParityInput): string[] {
  const { registry, pluginRows, groupMap, runtimeBase, expectedGroups } = input;
  const violations: string[] = [];

  for (const p of registry.patches) {
    const docGroup = groupMap[String(p.id)];
    if (docGroup !== undefined && p.group !== docGroup) {
      violations.push('registry row ' + p.id + ' group ' + p.group + ' disagrees with the plan doc group ' + docGroup);
    }
  }

  const total = registry.groups.reduce((n, g) => n + g.count, 0);
  if (total !== Object.values(expectedGroups).reduce((n, c) => n + c, 0)) {
    violations.push('registry group counts sum to ' + total + ', expected ' + Object.values(expectedGroups).reduce((n, c) => n + c, 0));
  }
  for (const g of registry.groups) {
    if (expectedGroups[g.id] !== g.count) violations.push('registry group ' + g.id + ' count ' + g.count + ', expected ' + expectedGroups[g.id]);
  }

  if (pluginRows.length !== 82) violations.push('.patches.json has ' + pluginRows.length + ' rows, expected 82');
  if (new Set(pluginRows.map((r) => r.id)).size !== 82) violations.push('.patches.json has duplicate ids');
  const missingDisposition = registry.patches.filter((p) => !p.disposition || !p.disposition.trim());
  const missingTarget = registry.patches.filter((p) => p.target === undefined || !p.target.trim());
  for (const p of missingDisposition) violations.push('registry row ' + p.id + ' missing disposition');
  for (const p of missingTarget) violations.push('registry row ' + p.id + ' missing target');

  if (runtimeBase) {
    const residue = scanRuntimeResidue(runtimeBase, pluginRows);
    for (const r of residue) violations.push('residual strict anchor #' + r.id + ' ' + r.name + ' in ' + r.file + ' (hits=' + r.hits + ')');
  }
  return violations;
}

export function scanRuntimeResidue(runtimeBase: string, pluginRows: PluginRow[]): { id: number; name: string; file: string; hits: number }[] {
  if (!fs.existsSync(runtimeBase)) return [];
  const out: { id: number; name: string; file: string; hits: number }[] = [];
  function scanDir(dir: string, depth: number): void {
    if (depth > 8) return;
    let entries: fs.Dirent[] = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name === 'node_modules' || e.name === '.cache') continue;
        scanDir(full, depth + 1);
        continue;
      }
      if (!/\.(js|mjs|cjs)$/.test(e.name)) continue;
      const rel = path.relative(runtimeBase, full).replace(/\\/g, '/');
      if (rel.startsWith('dsh-purge/')) continue;
      let text: string;
      try { text = fs.readFileSync(full, 'utf8'); } catch { continue; }
      for (const row of pluginRows) {
        if (!row.strict || !row.firstPattern) continue;
        const needle = row.firstPattern;
        let i = text.indexOf(needle);
        let hits = 0;
        while (i !== -1) { hits += 1; i = text.indexOf(needle, i + 1); }
        if (hits > 0) out.push({ id: row.id, name: row.name, file: rel, hits });
      }
    }
  }
  scanDir(runtimeBase, 0);
  return out;
}

const registry: Registry = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'scripts/patch-registry.json'), 'utf8'));
const pluginRows: PluginRow[] = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'scripts/.patches.json'), 'utf8'));
const groupMap: Record<string, string> = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'scripts/.id-group-map.json'), 'utf8'));

const total = registry.groups.reduce((n, g) => n + g.count, 0);
const infoMismatches: string[] = [];
for (const p of registry.patches) {
  const docGroup = groupMap[String(p.id)];
  if (docGroup && p.group !== docGroup) infoMismatches.push(p.id + ':' + p.group + '/doc ' + docGroup);
}

const runtimeBase = RUNTIME_BASE;
const violations = collectNativeParityViolations({ registry, pluginRows, groupMap, runtimeBase: fs.existsSync(runtimeBase) ? runtimeBase : null, expectedGroups: EXPECTED_GROUPS });

const missingDisposition = violations.filter((v) => v.includes('missing disposition'));
const missingTarget = violations.filter((v) => v.includes('missing target'));
const residue = violations.filter((v) => v.startsWith('residual strict anchor'));

console.log('verify-native-parity');
console.log('  registry rows:          ' + registry.patches.length + ' (remaining ' + (82 - registry.patches.length) + ' pending, tracked by .patches.json only)');
console.log('  group counts:           ' + registry.groups.map((g) => g.id + '=' + g.count).join(' ') + ' (sum ' + total + ')');
console.log('  missing disposition:    ' + (missingDisposition.length ? missingDisposition.join('\n                    ') : 'none'));
console.log('  missing target:         ' + (missingTarget.length ? missingTarget.join('\n                    ') : 'none'));
if (infoMismatches.length) console.log('  group mismatches (info): ' + infoMismatches.join(', '));
console.log('  runtime tree:           ' + (fs.existsSync(RUNTIME_BASE) ? RUNTIME_BASE : 'ABSENT (residue check skipped)'));
if (residue.length > 0) {
  console.log('  residual strict anchors: ' + residue.length);
  for (const r of residue.slice(0, 40)) console.log('    ' + r);
} else {
  console.log('  residual strict anchors: 0');
}
if (violations.length) {
  for (const v of violations.slice(0, 40)) {
    if (!v.startsWith('residual')) console.log('  ' + v);
  }
}

const byDisposition = new Map<string, number>();
for (const p of registry.patches) byDisposition.set(p.disposition ?? '?', (byDisposition.get(p.disposition ?? '?') ?? 0) + 1);
const pending = registry.patches.filter((p) => p.disposition === '待办');
console.log('  dispositions:           ' + [...byDisposition].map(([k, v]) => k + '=' + v).join(' '));
if (pending.length > 0) {
  console.log('  pending patches:        ' + pending.map((p) => '#' + p.id).join(' '));
}
const failed = violations.length;
console.log('  rows=' + registry.patches.length + ' failed=' + failed);
if (failed > 0) process.exit(1);


