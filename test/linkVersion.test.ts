import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateCondition, linkVersion, versionRulePasses } from '../src/utils/conditions'

// Versions: a collection's links can carry ?v=<code> (one of two QR codes for a product, say).
// A version rule passes or fails by the code on the link; no v is the default version.

const rule = (versions: unknown[], contains?: boolean) =>
  ({ type: 'and' as const, conditions: [{ type: 'version' as const, versions, ...(contains === undefined ? {} : { contains }) }] })
const check = (set: unknown, version?: string | null) =>
  validateCondition({ condition: set, user: { valid: false }, ...(version === undefined ? {} : { stats: { version } }) } as any)

test('the version is read off the link', () => {
  assert.equal(linkVersion({ search: '?v=trade' }), 'trade')
  assert.equal(linkVersion({ search: '?lang=fr&v=trade&utm_source=qr' }), 'trade')
  assert.equal(linkVersion({ search: '?lang=fr' }), null)
  assert.equal(linkVersion({ search: '?v=' }), null)
  assert.equal(linkVersion({ search: '', hash: '#/?collectionId=c1&v=trade' }), 'trade')
  assert.equal(linkVersion({}), null)
})

test('with no window and no address there is no version', () => {
  assert.equal(linkVersion(), null)
})

test('a rule saved as plain codes (old Console) matches its version only', async () => {
  assert.equal(await check(rule(['trade'], true), 'trade'), true)
  assert.equal(await check(rule(['trade'], true), 'retail'), false)
  assert.equal(await check(rule(['trade'], true), null), false)
})

test('a rule saved by the conditions editor ({ value, title }) reads the same', async () => {
  const saved = rule([{ value: 'trade', title: 'Trade' }], true)
  assert.equal(await check(saved, 'trade'), true)
  assert.equal(await check(saved, 'retail'), false)
  assert.equal(await check(saved, null), false)
})

test('"is not one of" hides for that version and shows for the rest', async () => {
  assert.equal(await check(rule([{ value: 'trade' }], false), 'trade'), false)
  assert.equal(await check(rule([{ value: 'trade' }], false), null), true)
})

test('the default version is null or an empty code', async () => {
  assert.equal(await check(rule([null], true), null), true)
  assert.equal(await check(rule([{ value: '', title: 'Default' }], true), null), true)
  assert.equal(await check(rule([''], true), null), true)
  assert.equal(await check(rule([null], true), 'trade'), false)
  assert.equal(await check(rule([{ value: '' }, { value: 'trade' }], true), 'trade'), true)
})

test('an empty version from the caller is the default too', async () => {
  assert.equal(await check(rule([null], true), ''), true)
})

test('a choice that was never saved still reads as "is not one of", as it always has', async () => {
  assert.equal(await check(rule(['trade']), 'trade'), false)
  assert.equal(await check(rule(['trade']), null), true)
})

test('when the caller gives no version, the one on the address is used', async () => {
  const g = globalThis as any
  const before = g.window
  g.window = { location: { search: '?v=trade', hash: '' } }
  try {
    assert.equal(await check(rule(['trade'], true)), true)
    assert.equal(await check(rule(['retail'], true)), false)
    // the caller's own answer wins, null included
    assert.equal(await check(rule(['trade'], true), null), false)
    assert.equal(await check(rule(['retail'], true), 'retail'), true)
  } finally {
    if (before === undefined) delete g.window
    else g.window = before
  }
})

test('the same test on its own, for a host that checks its own rules', () => {
  assert.equal(versionRulePasses({ versions: [{ value: 'trade' }], contains: true }, 'trade'), true)
  assert.equal(versionRulePasses({ versions: ['trade'], contains: true }, undefined), false)
  assert.equal(versionRulePasses({ versions: ['trade'], contains: false }, null), true)
  assert.equal(versionRulePasses({ contains: true }, 'trade'), false)
})
