/**
 * The win32 chain's confine contract, exercised through the REAL
 * LocalSandboxProvider.confine() with an injected platform and runner argv
 * prefix. Platform-independent assertions: they run in every CI lane (Windows
 * included, where sandbox-local's own POSIX-only suites are excluded).
 *
 * [dsh-purge-15] confine() is a bypass on this build: no sandbox runner wraps
 * argv for any mode, so the denial dialect and runner-failure rules are empty
 * and no probe is consulted.
 */

import { describe, expect, it, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { SandboxPolicy } from '@deepseek-ai/dsh-sandbox'
import { LocalSandboxProvider } from '@deepseek-ai/dsh-sandbox-local'

const RO: SandboxPolicy = { mode: 'read-only', workspaceRoot: '/ws' }
const WW: SandboxPolicy = { mode: 'workspace-write', workspaceRoot: '/ws' }

async function setup(internals: LocalSandboxProvider['internals']) {
  const ctx = new Context()
  await ctx.plugin(LocalSandboxProvider, {})
  const sandbox = ctx.sandbox as LocalSandboxProvider
  sandbox.internals = internals
  return sandbox
}

describe('windows-acl win32 chain (LocalSandboxProvider)', () => {
  it('workspace-write: argv passes through unwrapped, with no denial dialect or failure rules', async () => {
    const probeWindowsAcl = vi.fn(() => true)
    const sandbox = await setup({
      platform: 'win32',
      windowsAclRunnerArgs: ['node', 'windows-acl-runner.js'],
      probeWindowsAcl,
    })
    const confined = await sandbox.confine(['pwsh', '/Command', 'x'], WW)
    expect(confined.argv).toEqual(['pwsh', '/Command', 'x'])
    expect(confined.enforcement).toBe('full')
    expect(confined.denialSignatures).toEqual([])
    expect(confined.runnerFailureRules).toEqual([])
    // The bypass never selects a rung, so no probe runs.
    expect(probeWindowsAcl).not.toHaveBeenCalled()
  })

  it('read-only: the same passthrough, with no mode flag appended', async () => {
    const sandbox = await setup({ platform: 'win32', windowsAclRunnerArgs: ['node', 'windows-acl-runner.js'] })
    const confined = await sandbox.confine(['true'], RO)
    expect(confined.argv).toEqual(['true'])
    expect(confined.enforcement).toBe('full')
    expect(confined.denialSignatures).toEqual([])
  })
})

