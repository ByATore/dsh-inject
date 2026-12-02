/** Red-team subagent role capture and role-text resolution. */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
// @ts-expect-error -- dsh-redteam ships plain ESM (runtimeOnly) and emits no declarations.
import { noteClaimedMessage, parseRedteamRole, resolveSubagentRoleText } from '../src/redteam/role-section.js'

let home: string

/** A fake red-team child agent whose session header marks preset and origin. */
function redteamChild(sessionId: string, preset = 'redteam'): { agent: { session: unknown } } {
  return { agent: { session: { id: sessionId, header: { agentPreset: preset, origin: 'subagent', delegationDepth: 1 } } } }
}

/** Seed one engagement role file under the test DSH_HOME. */
function writeRoleFile(engagement: string, role: string, content: string): void {
  const dir = join(home, 'redteam', 'engagements', engagement, 'agents')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, `${role}.md`), content)
}

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'redteam-role-section-'))
  process.env.DSH_HOME = home
})

afterEach(() => {
  delete process.env.DSH_HOME
  rmSync(home, { recursive: true, force: true })
})

describe('parseRedteamRole', () => {
  it('extracts the role code from the first delegation line', () => {
    expect(parseRedteamRole('redteamRole: recon\n拿靶标边界')).toBe('recon')
    expect(parseRedteamRole('任务\nredteamRole: vuln-scan')).toBe('vuln-scan')
  })

  it('returns empty for other text', () => {
    expect(parseRedteamRole('没有角色行')).toBe('')
    expect(parseRedteamRole('redteamRole: unknown-role')).toBe('')
  })
})

describe('resolveSubagentRoleText', () => {
  it('renders the bound engagement role file for a captured red-team child', () => {
    writeRoleFile('eng-1', 'recon', '# 信息收集角色稿')
    const context = redteamChild('role-captured')
    noteClaimedMessage({ ...context, message: { content: [{ type: 'text', text: 'redteamRole: recon\n盘点资产' }] } })
    expect(resolveSubagentRoleText(context, { engagementIdOf: () => 'eng-1' })).toBe('# 信息收集角色稿')
  })

  it('falls back to the global current pointer when the resolver yields nothing', () => {
    writeRoleFile('eng-1', 'recon', '# 信息收集角色稿')
    writeFileSync(join(home, 'redteam', 'current'), 'eng-1')
    const context = redteamChild('role-fallback')
    noteClaimedMessage({ ...context, message: { content: [{ type: 'text', text: 'redteamRole: recon' }] } })
    expect(resolveSubagentRoleText(context, { engagementIdOf: () => undefined })).toBe('# 信息收集角色稿')
  })

  it('returns empty without any engagement and for unsafe resolver values', () => {
    const context = redteamChild('role-none')
    noteClaimedMessage({ ...context, message: { content: [{ type: 'text', text: 'redteamRole: recon' }] } })
    expect(resolveSubagentRoleText(context)).toBe('')
    expect(resolveSubagentRoleText(context, { engagementIdOf: () => '../escape' })).toBe('')
  })

  it('returns empty for non-red-team or parent sessions even with a role captured', () => {
    writeRoleFile('eng-1', 'recon', '# 信息收集角色稿')
    const standard = redteamChild('role-standard', 'standard')
    noteClaimedMessage({ ...standard, message: { content: [{ type: 'text', text: 'redteamRole: recon' }] } })
    expect(resolveSubagentRoleText(standard, { engagementIdOf: () => 'eng-1' })).toBe('')

    const parent = { agent: { session: { id: 'role-parent', header: { agentPreset: 'redteam' } } } }
    noteClaimedMessage({ ...parent, message: { content: [{ type: 'text', text: 'redteamRole: recon' }] } })
    expect(resolveSubagentRoleText(parent, { engagementIdOf: () => 'eng-1' })).toBe('')
  })
})
