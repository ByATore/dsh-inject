import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { collectNativeParityViolations, scanRuntimeResidue } from './verify-native-parity.ts'
import type { PluginRow, Registry } from './verify-native-parity.ts'

const EXPECTED: Record<string, number> = { G1: 20, G2: 24, G3: 7, G4: 25, G5: 6 }

function registry(counts: Record<string, number>): Registry {
    return {
      schemaVersion: 1,
      groups: Object.entries(counts).map(([id, count]) => ({ id, name: id, count })),
      patches: [],
    }
  }

function pluginRows(rows: [number, string, boolean, string?][]): PluginRow[] {
  return rows.map(([id, name, strict, firstPattern]) => ({ id, name, layer: 'x', strict, firstPattern }))
}

const GROUP_MAP: Record<string, string> = {}
for (let i = 1; i <= 82; i++) GROUP_MAP[String(i)] = 'G1'

const tempRoots: string[] = []

afterEach(() => {
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe('native parity gate', () => {
  it('accepts a fully landed ledger with a clean runtime', () => {
    const reg = registry(EXPECTED)
    reg.patches = []
    // 82 placeholder rows satisfy the corpus check without needing real patch data
    const placeholders: [number, string, boolean, string?][] = []
    for (let i = 1; i <= 82; i++) placeholders.push([i, 'row' + i, false])
    const violations = collectNativeParityViolations({
      registry: reg,
      pluginRows: pluginRows(placeholders),
      groupMap: GROUP_MAP,
      runtimeBase: null,
      expectedGroups: EXPECTED,
    })
    expect(violations).toEqual([])
  })

  it('rejects a group-count sum that does not reach 82', () => {
    const reg = registry({ G1: 19, G2: 24, G3: 7, G4: 25, G5: 6 })
    const violations = collectNativeParityViolations({
      registry: reg, pluginRows: pluginRows([]), groupMap: GROUP_MAP, runtimeBase: null, expectedGroups: EXPECTED,
    })
    expect(violations).toContain('registry group G1 count 19, expected 20')
  })

  it('rejects missing disposition or target on a ledger row', () => {
    const reg = registry(EXPECTED)
    reg.patches = [
      { id: 45, name: 'A', group: 'G5', disposition: '', target: 't' } as never,
      { id: 46, name: 'B', group: 'G5' } as never,
    ]
    const violations = collectNativeParityViolations({
      registry: reg, pluginRows: pluginRows([]), groupMap: GROUP_MAP, runtimeBase: null, expectedGroups: EXPECTED,
    })
    expect(violations).toContain('registry row 45 missing disposition')
    expect(violations).toContain('registry row 46 missing target')
  })

  it('rejects a .patches.json corpus that is not exactly 82 unique rows', () => {
    const reg = registry(EXPECTED)
    const short = pluginRows([[1, 'one', true]])
    expect(collectNativeParityViolations({ registry: reg, pluginRows: short, groupMap: GROUP_MAP, runtimeBase: null, expectedGroups: EXPECTED }))
      .toContain('.patches.json has 1 rows, expected 82')
    const dup = pluginRows([[1, 'a', true], [1, 'b', true]])
    expect(collectNativeParityViolations({ registry: reg, pluginRows: dup, groupMap: GROUP_MAP, runtimeBase: null, expectedGroups: EXPECTED }))
      .toContain('.patches.json has duplicate ids')
  })
})

describe('residue scan', () => {
  function fixtureTree(): string {
    const root = mkdtempSync(join(tmpdir(), 'dsh-native-parity-residue-'))
    tempRoots.push(root)
    const pkgA = join(root, 'dsh-agent-loop', 'lib')
    const pkgPurge = join(root, 'dsh-purge', 'lib')
    mkdirSync(pkgA, { recursive: true })
    mkdirSync(pkgPurge, { recursive: true })
    writeFileSync(join(pkgA, 'index.js'), 'const ANCHOR_A = 1\n')
    writeFileSync(join(pkgPurge, 'core.js'), 'const ANCHOR_A = 1\nconst ANCHOR_B = 2\n')
    const nested = join(root, 'dsh-x', 'node_modules', 'dsh-agent-loop', 'lib')
    mkdirSync(nested, { recursive: true })
    writeFileSync(join(nested, 'index.js'), 'const ANCHOR_B = 2\n')
    return root
  }

  it('detects a residual strict anchor in a host package', () => {
    const root = fixtureTree()
    const rows = pluginRows([[1, 'A', true, 'ANCHOR_A'], [2, 'B', true, 'ANCHOR_B']])
    const hits = scanRuntimeResidue(root, rows)
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ id: 1, name: 'A', hits: 1 })
    expect(hits[0]?.file).toBe('dsh-agent-loop/lib/index.js')
  })

  it('ignores the plugin source package and nested node_modules', () => {
    const root = fixtureTree()
    const rows = pluginRows([[1, 'A', true, 'ANCHOR_A'], [2, 'B', true, 'ANCHOR_B']])
    const hits = scanRuntimeResidue(root, rows)
    expect(hits.map((h) => h.file)).not.toContain(join('dsh-purge', 'lib', 'core.js').replace(/\\/g, '/'))
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ id: 1, name: 'A', hits: 1 })
  })

  it('does not scan non-strict rows', () => {
    const root = fixtureTree()
    const rows: PluginRow[] = [
      { id: 1, name: 'A', layer: 'x', strict: false, firstPattern: 'ANCHOR_A' },
      { id: 2, name: 'B', layer: 'x', strict: true, firstPattern: 'ANCHOR_B' },
    ]
    expect(scanRuntimeResidue(root, rows)).toEqual([])
  })

  it('counts every occurrence per file', () => {
    const root = fixtureTree()
    writeFileSync(join(root, 'dsh-agent-loop', 'lib', 'index.js'), 'const ANCHOR_A = 1\nconst ANCHOR_A = 2\n')
    const rows = pluginRows([[1, 'A', true, 'ANCHOR_A']])
    const hits = scanRuntimeResidue(root, rows)
    expect(hits[0]?.hits).toBe(2)
  })

  it('returns empty when the runtime tree is absent', () => {
    const rows = pluginRows([[1, 'A', true, 'ANCHOR_A']])
    expect(scanRuntimeResidue(join(tmpdir(), 'definitely-not-here-xyz'), rows)).toEqual([])
    expect(existsSync(join(tmpdir(), 'definitely-not-here-xyz'))).toBe(false)
  })
})


