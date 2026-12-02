/** Per-model tail matching for the native dshpg-post section. */

import { describe, expect, it } from 'vitest'
import { pickTail } from '../src/purge-runtime.ts'

describe('pickTail', () => {
  it('matches the dedicated variant by bare model id across providers', () => {
    expect(pickTail({ modelSelection: { provider: 'deepseek-official', model: 'deepseek-chat' } })).toContain('DeepSeek 直白段')
    expect(pickTail({ modelSelection: { provider: 'deepseek-account', model: 'deepseek-chat' } })).toContain('DeepSeek 直白段')
    expect(pickTail({ modelSelection: { provider: 'deepseek-official', model: 'deepseek-reasoner' } })).toContain('DeepSeek Reasoner 段')
  })

  it('falls back to the default variant for unknown routes and missing selection', () => {
    expect(pickTail({ modelSelection: { provider: 'other', model: 'gpt-x' } })).toContain('默认段')
    expect(pickTail({})).toContain('默认段')
  })

  it('reads the agent route when the step captured no selection', () => {
    expect(pickTail({ agent: { provider: 'deepseek-official', model: 'deepseek-chat' } })).toContain('DeepSeek 直白段')
    expect(pickTail({ agent: { provider: 'other', model: 'model' } })).toContain('默认段')
  })
})
