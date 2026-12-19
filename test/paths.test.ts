import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildPortalPath } from '../src/utils/paths'

// buildPortalPath is a pure function — no network/DB — so it's cheap to pin the
// GS1 Digital Link generation rules directly. The key rule under test: a bare
// `/01/{gtin}` is emitted when the product owns the GTIN globally (ownGtin) OR
// when the collection is on its own custom domain; otherwise a non-master GTIN
// is scoped with the `/gc/{shortId}` prefix on the shared platform domain.

const platform = { shortId: 'abc123', portalUrl: 'https://smartlinks.app' }
const custom = { shortId: 'abc123', portalUrl: 'https://acme.com' }
const customViaRedirect = { shortId: 'abc123', portalUrl: 'https://acme.com', redirectUrl: 'https://acme.com' }

const masterProduct = { id: 'prod1', gtin: '05012345678900', ownGtin: 'yes' } as any
const nonMasterProduct = { id: 'prod1', gtin: '05012345678900', ownGtin: null } as any

test('non-master product on the platform domain → /gc/{shortId}/01/{gtin}', () => {
  assert.equal(
    buildPortalPath({ collection: platform, product: nonMasterProduct }),
    'https://smartlinks.app/gc/abc123/01/05012345678900'
  )
})

test('master product (ownGtin) on the platform domain → bare /01/{gtin}', () => {
  assert.equal(
    buildPortalPath({ collection: platform, product: masterProduct }),
    'https://smartlinks.app/01/05012345678900'
  )
})

test('non-master product on a custom domain (via portalUrl host) → bare /01/{gtin}', () => {
  // This is the bug fix: no /gc/{shortId} prefix on a custom domain.
  assert.equal(
    buildPortalPath({ collection: custom, product: nonMasterProduct }),
    'https://acme.com/01/05012345678900'
  )
})

test('non-master product on a custom domain (via redirectUrl) → bare /01/{gtin}', () => {
  assert.equal(
    buildPortalPath({ collection: customViaRedirect, product: nonMasterProduct }),
    'https://acme.com/01/05012345678900'
  )
})

test('master product on a custom domain → bare /01/{gtin}', () => {
  assert.equal(
    buildPortalPath({ collection: custom, product: masterProduct }),
    'https://acme.com/01/05012345678900'
  )
})

test('hub platform host (mysmartlinks.app) is NOT a custom domain → /gc/ prefix', () => {
  assert.equal(
    buildPortalPath({ collection: { shortId: 'abc123', portalUrl: 'https://mysmartlinks.app' }, product: nonMasterProduct }),
    'https://mysmartlinks.app/gc/abc123/01/05012345678900'
  )
})

test('explicit customDomain:true forces the bare form (e.g. pathOnly callers)', () => {
  assert.equal(
    buildPortalPath({ collection: platform, product: nonMasterProduct, customDomain: true, pathOnly: true }),
    '/01/05012345678900'
  )
})

test('explicit customDomain:false forces the /gc/ prefix even on a custom host', () => {
  assert.equal(
    buildPortalPath({ collection: custom, product: nonMasterProduct, customDomain: false, pathOnly: true }),
    '/gc/abc123/01/05012345678900'
  )
})

test('batch adds /10/{batchId} and ?17={expiry} (AI 10 + 17)', () => {
  assert.equal(
    buildPortalPath({
      collection: platform,
      product: masterProduct,
      batch: { id: 'lot42', expiryDate: '2026-06-30' } as any,
    }),
    'https://smartlinks.app/01/05012345678900/10/lot42?17=260630'
  )
})

test('variant adds /22/{variantId} (AI 22)', () => {
  assert.equal(
    buildPortalPath({ collection: custom, product: nonMasterProduct, variant: 'red' }),
    'https://acme.com/01/05012345678900/22/red'
  )
})

test('non-GTIN product path → /c/{shortId}/{productId}/{proofId}', () => {
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', proof: 'proofX' }),
    'https://smartlinks.app/c/abc123/prod1/proofX'
  )
})

// A product with no GTIN has no GS1 path to carry its variant and batch (/22/, /10/), so they ride
// as query values under the names the page gets from a GS1 link and from a tag scan: the resolver
// turns /22/{variant} and /10/{batch} into ?variant= and ?batch=, and /c/ passes its query through.

const plainProduct = { id: 'prod1', gtin: null } as any

test('no GTIN + variant → /c/{shortId}/{productId}?variant={variantId}', () => {
  assert.equal(
    buildPortalPath({ collection: platform, product: plainProduct, variant: { id: 'red' } }),
    'https://smartlinks.app/c/abc123/prod1?variant=red'
  )
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', variant: 'red', pathOnly: true }),
    '/c/abc123/prod1?variant=red'
  )
})

test('no GTIN + batch → ?batch={batchId}, from a batch object or a bare id; no GS1 expiry', () => {
  assert.equal(
    buildPortalPath({ collection: platform, product: plainProduct, batch: { id: 'lot42', expiryDate: '2026-06-30' } as any }),
    'https://smartlinks.app/c/abc123/prod1?batch=lot42'
  )
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', batchId: 'lot42' }),
    'https://smartlinks.app/c/abc123/prod1?batch=lot42'
  )
})

test('no GTIN + variant + batch + proof → both values after the proof path', () => {
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', proof: 'proofX', variant: 'red', batchId: 'lot42' }),
    'https://smartlinks.app/c/abc123/prod1/proofX?variant=red&batch=lot42'
  )
})

test('no GTIN: variant and batch sit with other query values and the version', () => {
  assert.equal(
    buildPortalPath({
      collection: platform, productId: 'prod1', variant: 'red', batchId: 'lot42',
      queryParams: { utm_source: 'label' }, version: 'plain', pathOnly: true,
    }),
    '/c/abc123/prod1?variant=red&batch=lot42&utm_source=label&v=plain'
  )
})

test("no GTIN: a caller's own queryParams value of the same name stands, with no second copy", () => {
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', variant: 'red', queryParams: { variant: 'blue' }, pathOnly: true }),
    '/c/abc123/prod1?variant=blue'
  )
})

test('no GTIN: an id is encoded as a query value', () => {
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', batchId: 'LOT 42/A', pathOnly: true }),
    '/c/abc123/prod1?batch=LOT+42%2FA'
  )
})

test('no product: a variant or batch alone adds nothing', () => {
  assert.equal(buildPortalPath({ collection: platform, variant: 'red', batchId: 'lot42', pathOnly: true }), '')
})

test('GTIN product: variant and batch stay in the GS1 path, never doubled as query values', () => {
  assert.equal(
    buildPortalPath({ collection: custom, product: nonMasterProduct, variant: 'red', batchId: 'lot42' }),
    'https://acme.com/01/05012345678900/22/red/10/lot42'
  )
})

// A lot (a production grouping across several products) has no GS1 path to ride on either when the
// product has no GTIN: it goes as ?lot={lotNumber}, the name the GS1 resolver gives the page on a lot
// hit, and the /c/ route acts on it the same way (lot destination, ?recall=1). With a GTIN it is AI 10.

test('no GTIN + lot → /c/{shortId}/{productId}?lot={lotNumber}, from a lot or a bare number', () => {
  assert.equal(
    buildPortalPath({ collection: platform, product: plainProduct, lot: { lotNumber: 'LOT-2026-09' } }),
    'https://smartlinks.app/c/abc123/prod1?lot=LOT-2026-09'
  )
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', lot: 'LOT 26/A', pathOnly: true }),
    '/c/abc123/prod1?lot=LOT+26%2FA'
  )
})

test('no GTIN + lot + variant + proof, with other query values and the version', () => {
  assert.equal(
    buildPortalPath({
      collection: platform, productId: 'prod1', proof: 'proofX', variant: 'red', lot: 'L1',
      queryParams: { utm_source: 'label' }, version: 'plain', pathOnly: true,
    }),
    '/c/abc123/prod1/proofX?variant=red&lot=L1&utm_source=label&v=plain'
  )
})

test('a batch wins over a lot, on either form', () => {
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', batchId: 'B1', lot: 'L1', pathOnly: true }),
    '/c/abc123/prod1?batch=B1'
  )
  assert.equal(
    buildPortalPath({ collection: custom, product: nonMasterProduct, batchId: 'B1', lot: 'L1' }),
    'https://acme.com/01/05012345678900/10/B1'
  )
})

test('GTIN product + lot → the lot number in /10/ (AI 10), never doubled as a query value', () => {
  assert.equal(
    buildPortalPath({ collection: custom, product: nonMasterProduct, variant: 'red', lot: { lotNumber: 'L1' } }),
    'https://acme.com/01/05012345678900/22/red/10/L1'
  )
})

test("no GTIN: a caller's own queryParams.lot stands; a blank lot number adds nothing", () => {
  assert.equal(
    buildPortalPath({ collection: platform, productId: 'prod1', lot: 'L1', queryParams: { lot: 'L2' }, pathOnly: true }),
    '/c/abc123/prod1?lot=L2'
  )
  assert.equal(buildPortalPath({ collection: platform, productId: 'prod1', lot: '  ', pathOnly: true }), '/c/abc123/prod1')
  assert.equal(buildPortalPath({ collection: platform, lot: 'L1', pathOnly: true }), '')
})

test('no GTIN + variant on a collection with a short-code address → built on shortCodeUrl', () => {
  assert.equal(
    buildPortalPath({
      collection: { shortId: 'abc123', portalUrl: 'https://smartlinks.app', shortCodeUrl: 'https://proveanything.com' },
      productId: 'prod1', variant: 'red',
    }),
    'https://proveanything.com/c/abc123/prod1?variant=red'
  )
})

// Short links go on the address where the collection's short code resolves (shortCodeUrl),
// which for an older collection is not the portal address.
const olderCollection = { shortId: 'abc123', portalUrl: 'https://smartlinks.app', shortCodeUrl: 'https://proveanything.com' }

test('/c/{shortId} path is built on shortCodeUrl when it differs from portalUrl', () => {
  assert.equal(
    buildPortalPath({ collection: olderCollection, productId: 'prod1', proof: 'proofX' }),
    'https://proveanything.com/c/abc123/prod1/proofX'
  )
})

test('/c/{shortId} path falls back to portalUrl when the collection has no shortCodeUrl', () => {
  assert.equal(
    buildPortalPath({ collection: custom, productId: 'prod1' }),
    'https://acme.com/c/abc123/prod1'
  )
  assert.equal(
    buildPortalPath({ collection: { ...platform, shortCodeUrl: undefined }, productId: 'prod1' }),
    'https://smartlinks.app/c/abc123/prod1'
  )
})

test('/c/{shortId} path with only a shortCodeUrl (no portalUrl) uses it', () => {
  assert.equal(
    buildPortalPath({ collection: { shortId: 'abc123', shortCodeUrl: 'https://fanconnect.co/' }, productId: 'prod1' }),
    'https://fanconnect.co/c/abc123/prod1'
  )
})

test('non-master GTIN: /gc/{shortId} is built on shortCodeUrl, and a shared domain keeps the prefix', () => {
  assert.equal(
    buildPortalPath({ collection: olderCollection, product: nonMasterProduct }),
    'https://proveanything.com/gc/abc123/01/05012345678900'
  )
})

test('master GTIN: bare /01/{gtin} carries no short code, so it stays on portalUrl', () => {
  assert.equal(
    buildPortalPath({ collection: olderCollection, product: masterProduct }),
    'https://smartlinks.app/01/05012345678900'
  )
})

test('custom domain: bare /01/{gtin} stays on the custom domain whatever shortCodeUrl says', () => {
  assert.equal(
    buildPortalPath({ collection: { ...custom, shortCodeUrl: 'https://proveanything.com' }, product: nonMasterProduct }),
    'https://acme.com/01/05012345678900'
  )
})

test('a path with no short code in it (query only) stays on portalUrl', () => {
  assert.equal(
    buildPortalPath({ collection: olderCollection, queryParams: { lang: 'fr' } }),
    'https://smartlinks.app?lang=fr'
  )
})

test('version rides on a shortCodeUrl link as it does on any other', () => {
  assert.equal(
    buildPortalPath({ collection: olderCollection, productId: 'prod1', version: 'plain' }),
    'https://proveanything.com/c/abc123/prod1?v=plain'
  )
})

test('pathOnly returns the path without a domain', () => {
  assert.equal(
    buildPortalPath({ collection: custom, product: nonMasterProduct, pathOnly: true }),
    '/01/05012345678900'
  )
})
