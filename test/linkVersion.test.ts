import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateCondition, linkVersion, versionRulePasses, withLinkVersion, collectionVersions } from '../src/utils/conditions'
import { buildGs1DigitalLink, buildPortalPath } from '../src/utils/paths'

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

test('a link built for a version carries v after the GS1 data attributes', () => {
  const collection = { shortId: 'abc123', portalUrl: 'https://id.brand.com' }
  assert.equal(buildGs1DigitalLink({ collection, gtin: '05012345678900', version: 'plain' }), 'https://id.brand.com/01/05012345678900?v=plain')
  assert.equal(
    buildGs1DigitalLink({ collection, gtin: '05012345678900', lot: 'LOT42', expiry: '2026-06-30', version: 'plain' }),
    'https://id.brand.com/01/05012345678900/10/LOT42?17=260630&v=plain',
  )
  // the default version: no v at all
  assert.equal(buildGs1DigitalLink({ collection, gtin: '05012345678900', version: null }), 'https://id.brand.com/01/05012345678900')
  assert.equal(buildGs1DigitalLink({ collection, gtin: '05012345678900', version: '' }), 'https://id.brand.com/01/05012345678900')
  // a v handed in as a plain query parameter is replaced, not doubled
  assert.equal(buildGs1DigitalLink({ collection, gtin: '05012345678900', queryParams: { v: 'old' }, version: 'plain' }), 'https://id.brand.com/01/05012345678900?v=plain')
})

test('buildPortalPath takes the version on both kinds of link', () => {
  const collection = { shortId: 'abc123' }
  assert.equal(buildPortalPath({ collection, productId: 'prod1', version: 'plain' }), 'https://smartlinks.app/c/abc123/prod1?v=plain')
  assert.equal(buildPortalPath({ collection, productId: 'prod1', version: 'plain', pathOnly: true }), '/c/abc123/prod1?v=plain')
  assert.equal(buildPortalPath({ collection, productId: 'prod1' }), 'https://smartlinks.app/c/abc123/prod1')
  const product = { id: 'prod1', gtin: '05012345678900', ownGtin: true } as any
  assert.equal(buildPortalPath({ collection, product, version: 'plain' }), 'https://smartlinks.app/01/05012345678900?v=plain')
  // what was built reads back
  const built = new URL(buildPortalPath({ collection, product, version: 'a b' }))
  assert.equal(linkVersion({ search: built.search }), 'a b')
})

test('withLinkVersion sets, replaces and removes v and leaves the rest alone', () => {
  assert.equal(withLinkVersion('https://id.brand.com/01/05012345678900', 'plain'), 'https://id.brand.com/01/05012345678900?v=plain')
  assert.equal(withLinkVersion('https://id.brand.com/01/05012345678900?17=260630&3103=000500', 'plain'), 'https://id.brand.com/01/05012345678900?17=260630&3103=000500&v=plain')
  assert.equal(withLinkVersion('https://id.brand.com/c/abc/p1?v=old&x=1', 'new'), 'https://id.brand.com/c/abc/p1?x=1&v=new')
  assert.equal(withLinkVersion('/c/abc123/prod1?v=plain', null), '/c/abc123/prod1')
  assert.equal(withLinkVersion('/c/abc123/prod1?v=plain&x=1#top', ''), '/c/abc123/prod1?x=1#top')
  assert.equal(withLinkVersion('/c/abc123/prod1#top', 'plain'), '/c/abc123/prod1?v=plain#top')
  assert.equal(withLinkVersion('https://id.brand.com/x?name=a%20b', 'a b'), 'https://id.brand.com/x?name=a%20b&v=a%20b')
  assert.equal(withLinkVersion('', 'plain'), '')
  assert.equal(linkVersion({ search: '?' + withLinkVersion('https://x.test/p', 'a b').split('?')[1] }), 'a b')
})

test('collectionVersions tidies the list a collection keeps', () => {
  assert.deepEqual(collectionVersions(null), [])
  assert.deepEqual(collectionVersions({}), [])
  assert.deepEqual(collectionVersions({ versions: 'x' }), [])
  assert.deepEqual(
    collectionVersions({ versions: [{ title: 'Marketing', code: 'mkt', description: ' Story ' }, { code: ' plain ' }, { title: 'No code' }, null, { title: 'Again', code: 'mkt' }] }),
    [{ title: 'Marketing', code: 'mkt', description: 'Story' }, { title: 'plain', code: 'plain' }],
  )
})
