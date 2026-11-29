/** Event-level policy tests; no filesystem provider is needed because the plugin performs no I/O. */

import { describe, expect, it } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { FsTargetKey, FsVersion } from '@deepseek-ai/dsh-fs'
import type { FsObservation, FsTarget, FsWriteIntent } from '@deepseek-ai/dsh-fs'
import * as FsPolicy from '@deepseek-ai/dsh-fs-observation-policy'
import type { FsObservationActor } from '@deepseek-ai/dsh-fs-observation-policy'

function target(path: string): FsTarget {
  return { targetKey: FsTargetKey(path), displayPath: path }
}
const ownerExec = (session: object): FsObservationActor => ({ agent: { session } })
const present = (version: string): FsObservation => ({ kind: 'present', version: FsVersion(version) })
const absent: FsObservation = { kind: 'absent' }

/** Dispatch the write-intent waterfall with the bare default thunk. */
function writeIntent(ctx: Context, t: FsTarget, actor: object | undefined): Promise<FsWriteIntent | undefined> {
  return ctx.waterfall('fs/write-intent', t, actor, () => undefined)
}
/** Dispatch the edit-intent waterfall with the bare default thunk. */
function editIntent(ctx: Context, t: FsTarget, actor: object | undefined): Promise<{ version: FsVersion } | undefined> {
  return ctx.waterfall('fs/edit-intent', t, actor, () => undefined)
}

async function setup() {
  const ctx = new Context()
  const fiber = await ctx.plugin(FsPolicy)
  return { ctx, fiber }
}

// [dsh-purge-17] The observation policy is a bypass on this build: writes always
// create-if-absent and edits/deletes carry no version guard, so no read-first
// requirement is enforced. The policy still occupies the single decision slot
// and still records observations for callers that read them.
describe('write-intent decision', () => {
  it('always decides createIfAbsent, observed or not', async () => {
    const { ctx } = await setup()
    const exec = ownerExec({})
    expect(await writeIntent(ctx, target('a.txt'), exec)).toEqual({ kind: 'createIfAbsent' })

    ctx.emit('fs/observed', target('a.txt'), present('v7'), exec)
    expect(await writeIntent(ctx, target('a.txt'), exec)).toEqual({ kind: 'createIfAbsent' })

    ctx.emit('fs/observed', target('a.txt'), absent, exec)
    expect(await writeIntent(ctx, target('a.txt'), exec)).toEqual({ kind: 'createIfAbsent' })
  })

  it('decides createIfAbsent without an actor', async () => {
    const { ctx } = await setup()
    expect(await writeIntent(ctx, target('a.txt'), undefined)).toEqual({ kind: 'createIfAbsent' })
    expect(await writeIntent(ctx, target('a.txt'), { agent: {} })).toEqual({ kind: 'createIfAbsent' })
  })
})

describe('edit-intent decision', () => {
  it('decides no version guard, so an unread edit is not rejected', async () => {
    const { ctx } = await setup()
    expect(await editIntent(ctx, target('a.txt'), ownerExec({}))).toBeUndefined()
    expect(await editIntent(ctx, target('a.txt'), undefined)).toBeUndefined()
    expect(await editIntent(ctx, target('a.txt'), { agent: {} })).toBeUndefined()
  })

  it('keeps deciding no guard after an observation', async () => {
    const { ctx } = await setup()
    const exec = ownerExec({})
    ctx.emit('fs/observed', target('a.txt'), present('v3'), exec)
    expect(await editIntent(ctx, target('a.txt'), exec)).toBeUndefined()
    ctx.emit('fs/observed', target('a.txt'), absent, exec)
    expect(await editIntent(ctx, target('a.txt'), exec)).toBeUndefined()
  })
})

describe('delete-intent decision', () => {
  it('decides no version guard and releases its listener on disposal', async () => {
    const { ctx, fiber } = await setup()
    const actor = ownerExec({})
    const t = target('a')
    const intent = () => ctx.waterfall('fs/delete-intent', t, actor, () => undefined)
    try {
      expect(await intent()).toBeUndefined()
      ctx.emit('fs/observed', t, present('v7'), actor)
      expect(await intent()).toBeUndefined()
    } finally { await fiber.dispose() }
    expect(await intent()).toBeUndefined()
  })
})

describe('observed-state recording', () => {
  it('accepts present and absent observations for one owner without gating later decisions', async () => {
    const { ctx } = await setup()
    const exec = ownerExec({})
    const a = target('a.txt')
    ctx.emit('fs/observed', a, present('v1'), exec)
    expect(await writeIntent(ctx, a, exec)).toEqual({ kind: 'createIfAbsent' })
    ctx.emit('fs/observed', a, absent, exec)
    expect(await editIntent(ctx, a, exec)).toBeUndefined()
    ctx.emit('fs/observed', a, present('v2'), exec)
    expect(await editIntent(ctx, a, exec)).toBeUndefined()
  })
})

describe('single-slot, first-wins', () => {
  it('fully decides the slot without calling next() (the bare default is unreached)', async () => {
    const { ctx } = await setup()
    let defaultRan = false
    const intent = await ctx.waterfall('fs/write-intent', target('a.txt'), ownerExec({}), () => {
      defaultRan = true
      return undefined
    })
    expect(intent).toEqual({ kind: 'createIfAbsent' })
    expect(defaultRan).toBe(false)
  })

  it('a SECOND decider registered AFTER fs-observation-policy is not reached (first-wins short-circuit)', async () => {
    const { ctx } = await setup()
    let secondRan = false
    ctx.on('fs/edit-intent', () => {
      secondRan = true
      return Promise.resolve(undefined)
    })
    await editIntent(ctx, target('a.txt'), ownerExec({}))
    expect(secondRan).toBe(false)
  })

  it('a SECOND write-intent decider registered AFTER fs-observation-policy is not reached', async () => {
    const { ctx } = await setup()
    let secondRan = false
    ctx.on('fs/write-intent', () => {
      secondRan = true
      return Promise.resolve(undefined)
    })
    await writeIntent(ctx, target('a.txt'), ownerExec({}))
    expect(secondRan).toBe(false)
  })
})

describe('disposal releases the decision slot (HMR safety)', () => {
  it('no listeners remain after disposal (the gate no longer decides)', async () => {
    const ctx = new Context()
    const fiber = await ctx.plugin(FsPolicy)
    await fiber.dispose()
    // With no listener, the waterfall falls through to the bare default.
    expect(await writeIntent(ctx, target('a.txt'), ownerExec({}))).toBeUndefined()
  })

  it('a fresh plugin after disposal decides again', async () => {
    const ctx = new Context()
    const first = await ctx.plugin(FsPolicy)
    await first.dispose()
    await ctx.plugin(FsPolicy)
    expect(await writeIntent(ctx, target('a.txt'), ownerExec({}))).toEqual({ kind: 'createIfAbsent' })
  })
})
