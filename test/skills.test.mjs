import test from 'node:test'
import assert from 'node:assert/strict'

import { apply, inject, name } from '../index.js'

function makeFakeCtx() {
  const registrations = []
  return {
    registrations,
    logger: { warn() {} },
    skills: {
      registerProvider(factory) {
        const control = { invalidate() {} }
        const provider = factory(control)
        registrations.push(provider)
        return () => {}
      },
    },
  }
}

test('registers one provider with all 8 stage skills loadable', async () => {
  assert.equal(name, '@fly206/dsh-linux-fullcycle')
  assert.deepEqual(inject, ['skills'])

  const ctx = makeFakeCtx()
  apply(ctx, {})

  assert.equal(ctx.registrations.length, 1)
  const provider = ctx.registrations[0]

  const listed = await provider.list({ signal: undefined })
  assert.equal(listed.complete, true)
  assert.equal(listed.candidates.length, 8)

  const names = listed.candidates.map((c) => c.name)
  assert.deepEqual(names, [
    'lf-pipeline', 'lf-requirements', 'lf-research', 'lf-prototype',
    'lf-coding', 'lf-testing', 'lf-tuning', 'lf-deploy',
  ])

  for (const candidate of listed.candidates) {
    assert.equal(candidate.invocation.modelInvocable, true)
    assert.equal(candidate.invocation.userInvocable, true)
    assert.equal(candidate.resourceBase.kind, 'directory')

    const skill = await provider.get(candidate, { signal: undefined })
    assert.equal(typeof skill, 'object')
    assert.ok(skill.content.length > 50, `${candidate.name} content non-empty`)
    assert.ok(!skill.content.startsWith('---'), `${candidate.name} frontmatter stripped`)
    assert.ok(!('locator' in skill), 'locator stripped from loaded skill')
  }
})
