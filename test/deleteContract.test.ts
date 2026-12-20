import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as ts from 'typescript'
import * as SL from '../src/api'
import { initializeApi, configureSdkCache } from '../src/http'

// Every function that sends a DELETE, checked against the API's own table of its delete routes.
//
// test/fixtures/api-deletes.json is a copy of the server's table (prove: services/apiVersion/deletes.json).
// Each DELETE route there is one of three kinds:
//
//   delete   deletes the thing the address names. A caller on API version 2027-01, which is every SDK 3
//            caller, gets { id, deleted: true } from it (with a little more beside it on a few), so the
//            function returns `Deleted`.
//   parent   takes one thing out of another and answers the other (a person out of a group).
//   other    not a delete of a thing (a release, a cancel, a revoke): its answer says what happened.
//
// This test makes each function's real request and holds it to that table, so the SDK and the API cannot
// drift apart:
//
//   1. the request is a DELETE to a route the table knows, of the kind the row says;
//   2. a function for a "delete" route hands back the answer as it came, and declares `Deleted`;
//   3. every function in src/api that sends a DELETE has a row here.
//
// Copy the table again whenever the server's changes, and run this.

type Entry = { path: string; kind: 'delete' | 'parent' | 'other' }
const table: Entry[] = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'api-deletes.json'), 'utf8'))
const compiled = table.map((e) => ({
  e,
  re: new RegExp('^' + e.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:[A-Za-z_]\w*/g, '[^/]+') + '/?$'),
}))
const routeOf = (where: string) => compiled.find((x) => x.re.test(where))?.e

const C = 'c1'
type Row = { name: string; fn?: string; call: () => Promise<any> }
/** `fn`: the function's name in the source, where a row is one of several ways to call it. */

// Functions that delete a thing: each returns Deleted.
const DELETES: Row[] = [
  { name: 'ai.sessions.admin.remove', fn: 'aiInternal.sessions.remove', call: () => SL.ai.sessions.admin.remove('s1', { collectionId: C }) },
  { name: 'ai.clearSession', fn: 'aiInternal.publicClient.clearSession', call: () => SL.ai.clearSession('s1', { collectionId: C }) },
  { name: 'ai.sessions.remove', fn: 'aiInternal.publicClient.sessions.remove', call: () => SL.ai.sessions.remove('s1', { collectionId: C }) },
  { name: 'userAppData.remove', call: () => SL.userAppData.remove('d1', { appId: 'a1' }) },
  { name: 'userAppData.removeConfig', call: () => SL.userAppData.removeConfig('a1') },
  { name: 'appConfiguration.admin.removeConfig', call: () => SL.appConfiguration.admin.removeConfig({ collectionId: C, appId: 'a1' }) },
  { name: 'appConfiguration.admin.removeConfig (a product)', fn: 'appConfiguration.admin.removeConfig', call: () => SL.appConfiguration.admin.removeConfig({ collectionId: C, productId: 'p1', appId: 'a1' }) },
  { name: 'appConfiguration.admin.removeDataItem', call: () => SL.appConfiguration.admin.removeDataItem({ collectionId: C, appId: 'a1', itemId: 'd1' }) },
  { name: 'appConfiguration.admin.removeDataItem (a product)', fn: 'appConfiguration.admin.removeDataItem', call: () => SL.appConfiguration.admin.removeDataItem({ collectionId: C, productId: 'p1', appId: 'a1', itemId: 'd1' }) },
  { name: 'appConfiguration.admin.removeDataItem (a batch)', fn: 'appConfiguration.admin.removeDataItem', call: () => SL.appConfiguration.admin.removeDataItem({ collectionId: C, productId: 'p1', batchId: 'b1', appId: 'a1', itemId: 'd1' }) },
  { name: 'appConfiguration.admin.removeDataItem (a variant)', fn: 'appConfiguration.admin.removeDataItem', call: () => SL.appConfiguration.admin.removeDataItem({ collectionId: C, productId: 'p1', variantId: 'v1', appId: 'a1', itemId: 'd1' }) },
  { name: 'app.cases.admin.remove', call: () => SL.app.cases.admin.remove('x1', { collectionId: C, appId: 'a1' }) },
  { name: 'app.threads.admin.remove', call: () => SL.app.threads.admin.remove('x1', { collectionId: C, appId: 'a1' }) },
  { name: 'app.records.admin.remove', call: () => SL.app.records.admin.remove('x1', { collectionId: C, appId: 'a1' }) },
  { name: 'assets.admin.removeScoped', call: () => SL.assets.admin.removeScoped('as1', { collectionId: C }) },
  { name: 'assets.admin.remove', call: () => SL.assets.admin.remove('as1', { collectionId: C }) },
  { name: 'attestation.remove', call: () => SL.attestation.remove(C, 'p1', 'pr1', 'at1') },
  { name: 'authKit.removeAccount', call: () => SL.authKit.removeAccount('kit1', { password: 'pw', confirmText: 'DELETE' }) },
  { name: 'authKit.removeMfaFactor', call: () => SL.authKit.removeMfaFactor('kit1', { factor: 'totp' as any, password: 'pw' }) },
  { name: 'authKit.revokeTrustedDevice', call: () => SL.authKit.revokeTrustedDevice('d1', { clientId: 'kit1' }) },
  { name: 'authKit.admin.removeSecret', call: () => SL.authKit.admin.removeSecret('kit1', { collectionId: C, name: 'google' }) },
  { name: 'authKit.admin.remove', call: () => SL.authKit.admin.remove('kit1', { collectionId: C }) },
  { name: 'batches.admin.remove', call: () => SL.batches.admin.remove('b1', { collectionId: C, productId: 'p1' }) },
  { name: 'bookings.slots.admin.remove', call: () => SL.bookings.slots.admin.remove('s1', { collectionId: C, appId: 'a1' }) },
  { name: 'bookings.blocks.admin.remove', call: () => SL.bookings.blocks.admin.remove('b1', { collectionId: C, appId: 'a1' }) },
  { name: 'broadcasts.admin.remove', call: () => SL.broadcasts.admin.remove('b1', { collectionId: C }) },
  { name: 'claimSets.admin.remove', call: () => SL.claimSets.admin.remove('12', { collectionId: C }) },
  { name: 'claimSets.admin.remove (your own set)', fn: 'claimSets.admin.remove', call: () => SL.claimSets.admin.remove('12', { collectionId: {} }) },
  { name: 'collections.admin.remove', call: () => SL.collections.admin.remove(C) },
  { name: 'companies.admin.remove', call: () => SL.companies.admin.remove('co1', { collectionId: C }) },
  { name: 'companies.contacts.admin.remove', call: () => SL.companies.contacts.admin.remove('ct1', { collectionId: C, companyId: 'co1' }) },
  { name: 'conditions.admin.remove', call: () => SL.conditions.admin.remove('cond1', { collectionId: C }) },
  { name: 'contacts.admin.remove', call: () => SL.contacts.admin.remove('ct1', { collectionId: C }) },
  { name: 'containers.admin.remove', call: () => SL.containers.admin.remove('box1', { collectionId: C }) },
  { name: 'crates.admin.remove', call: () => SL.crates.admin.remove('cr1', { collectionId: C }) },
  { name: 'facets.admin.remove', call: () => SL.facets.admin.remove('colour', { collectionId: C }) },
  { name: 'facets.admin.removeValue', call: () => SL.facets.admin.removeValue('red', { collectionId: C, facetKey: 'colour' }) },
  { name: 'files.admin.remove', call: () => SL.files.admin.remove('f1', { collectionId: C }) },
  { name: 'forms.admin.remove', call: () => SL.forms.admin.remove('f1', { collectionId: C }) },
  { name: 'integrations.admin.removeFlow', call: () => SL.integrations.admin.removeFlow('fl1', { collectionId: C }) },
  { name: 'integrations.admin.removeLibraryConnector', call: () => SL.integrations.admin.removeLibraryConnector('lib.hubspot', { collectionId: C }) },
  { name: 'interactions.admin.remove', call: () => SL.interactions.admin.remove('i1', { collectionId: C }) },
  { name: 'journeys.admin.remove', call: () => SL.journeys.admin.remove('j1', { collectionId: C }) },
  { name: 'knowledge.admin.removeSet', call: () => SL.knowledge.admin.removeSet('faq', { collectionId: C }) },
  { name: 'knowledge.admin.removeSource', call: () => SL.knowledge.admin.removeSource('src1', { collectionId: C }) },
  { name: 'lots.admin.remove', call: () => SL.lots.admin.remove('l1', { collectionId: C }) },
  { name: 'loyalty.admin.remove', call: () => SL.loyalty.admin.remove('sch1', { collectionId: C }) },
  { name: 'loyalty.admin.removeEarningRule', call: () => SL.loyalty.admin.removeEarningRule('r1', { collectionId: C, schemeId: 'sch1' }) },
  { name: 'orders.admin.remove', call: () => SL.orders.admin.remove('o1', { collectionId: C }) },
  { name: 'products.admin.remove', call: () => SL.products.admin.remove('p1', { collectionId: C }) },
  { name: 'proofs.admin.remove', call: () => SL.proofs.admin.remove('pr1', { collectionId: C, productId: 'p1' }) },
  { name: 'secrets.admin.removeOwn', call: () => SL.secrets.admin.removeOwn('stripe', { collectionId: C, appId: 'a1' }) },
  { name: 'secrets.admin.remove', call: () => SL.secrets.admin.remove('ref1', { collectionId: C }) },
  { name: 'segments.admin.remove', call: () => SL.segments.admin.remove('seg1', { collectionId: C }) },
  { name: 'serviceAccounts.admin.remove', call: () => SL.serviceAccounts.admin.remove('sa1', { collectionId: C }) },
  { name: 'shortLinks.admin.remove', call: () => SL.shortLinks.admin.remove('sl1', { collectionId: C }) },
  { name: 'shop.admin.removePrice', call: () => SL.shop.admin.removePrice('pr1', { collectionId: C }) },
  { name: 'shop.admin.removeDiscount', call: () => SL.shop.admin.removeDiscount('dc1', { collectionId: C }) },
  { name: 'memberships.admin.removePlan', call: () => SL.memberships.admin.removePlan('gold', { collectionId: C }) },
  { name: 'memberships.admin.removePrice', call: () => SL.memberships.admin.removePrice('pr1', { collectionId: C }) },
  { name: 'tags.admin.remove', call: () => SL.tags.admin.remove('t1', { collectionId: C }) },
  { name: 'templates.admin.remove', call: () => SL.templates.admin.remove('tpl1', { collectionId: C }) },
  { name: 'userGroups.admin.remove', call: () => SL.userGroups.admin.remove('g1', { collectionId: C }) },
  { name: 'variants.admin.remove', call: () => SL.variants.admin.remove('v1', { collectionId: C, productId: 'p1' }) },
]

// Functions that send a DELETE and do not delete a thing: they keep an answer of their own.
const NOT_DELETES: (Row & { kind: 'parent' | 'other' })[] = [
  { name: 'app.threads.removeReply', kind: 'parent', call: () => SL.app.threads.removeReply('r1', { collectionId: C, appId: 'a1', threadId: 't1' }) },
  { name: 'claimSets.ranges.admin.removeMember', kind: 'parent', call: () => SL.claimSets.ranges.admin.removeMember('abc', { claimSetId: '12', groupId: 'g1', collectionId: C }) },
  { name: 'claimSets.ranges.admin.removeMember (a partner)', fn: 'claimSets.ranges.admin.removeMember', kind: 'parent', call: () => SL.claimSets.ranges.admin.removeMember('abc', { claimSetId: '12', groupId: 'g1', partnerId: 'pt1' }) },
  { name: 'orders.admin.removeItems', kind: 'parent', call: () => SL.orders.admin.removeItems('o1', { collectionId: C, itemIds: ['i1'] }) },
  { name: 'userGroups.admin.removeMember', kind: 'parent', call: () => SL.userGroups.admin.removeMember('g1', { collectionId: C, userId: 'u1' }) },
  { name: 'collections.admin.releaseDomain', kind: 'other', call: () => SL.collections.admin.releaseDomain(C, { domain: 'id.acme.com' }) },
  { name: 'containers.admin.removeItems', kind: 'other', call: () => SL.containers.admin.removeItems('box1', { collectionId: C, ids: ['i1'] }) },
  { name: 'integrations.admin.cancelLogging', kind: 'other', call: () => SL.integrations.admin.cancelLogging('conn1', { collectionId: C }) },
  { name: 'integrations.admin.disconnectConnector', kind: 'other', call: () => SL.integrations.admin.disconnectConnector('app1', { collectionId: C }) },
  { name: 'integrations.admin.removeConnectorOAuthApp', kind: 'other', call: () => SL.integrations.admin.removeConnectorOAuthApp('app1', { collectionId: C }) },
  { name: 'payments.admin.cancelSetupRequest', kind: 'other', call: () => SL.payments.admin.cancelSetupRequest({ collectionId: C }) },
  { name: 'proofs.revokeGrant', kind: 'other', call: () => SL.proofs.revokeGrant('gr1', { collectionId: C, productId: 'p1', proofId: 'pr1' }) },
  { name: 'serviceAccounts.admin.removeFrom', kind: 'other', call: () => SL.serviceAccounts.admin.removeFrom('sa1', { collectionId: C, otherCollectionId: 'c2' }) },
]

// Ways of calling a delete function that the API has no route for: the call is a 404. Known, and
// written down so that it is seen; a row here fails once the API gains the route (move it up then).
const NO_ROUTE: Row[] = [
  { name: 'assets.admin.removeScoped (a product\'s asset)', fn: 'assets.admin.removeScoped', call: () => SL.assets.admin.removeScoped('as1', { collectionId: C, productId: 'p1' }) },
  { name: 'assets.admin.removeScoped (an item\'s asset)', fn: 'assets.admin.removeScoped', call: () => SL.assets.admin.removeScoped('as1', { collectionId: C, productId: 'p1', proofId: 'pr1' }) },
  { name: 'appConfiguration.admin.removeConfig (a batch)', fn: 'appConfiguration.admin.removeConfig', call: () => SL.appConfiguration.admin.removeConfig({ collectionId: C, productId: 'p1', batchId: 'b1', appId: 'a1' }) },
  { name: 'appConfiguration.admin.removeConfig (a variant)', fn: 'appConfiguration.admin.removeConfig', call: () => SL.appConfiguration.admin.removeConfig({ collectionId: C, productId: 'p1', variantId: 'v1', appId: 'a1' }) },
]

const ANSWER = { id: 'the-id', deleted: true }

describe('every function that sends a DELETE keeps to the API\'s delete table', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string }[]

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      calls.push({ method: (init.method || 'GET').toUpperCase(), url: String(url) })
      return new Response(JSON.stringify(ANSWER), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const sent = async (row: Row) => {
    const result = await row.call()
    assert.ok(calls.length >= 1, 'made no request')
    const c = calls[calls.length - 1]
    assert.equal(c.method, 'DELETE', `sent a ${c.method}`)
    return { where: new URL(c.url).pathname.replace(/^\/api\/v1/, ''), result }
  }

  for (const row of DELETES) {
    test(`${row.name}: a delete, answered { id, deleted: true }`, async () => {
      const { where, result } = await sent(row)
      const e = routeOf(where)
      assert.ok(e, `DELETE ${where} is not a route the API has`)
      assert.equal(e!.kind, 'delete', `DELETE ${e!.path} is "${e!.kind}" in the table: this row belongs with the others`)
      assert.deepEqual(result, ANSWER, 'the function changed the answer on its way back')
    })
  }

  for (const row of NOT_DELETES) {
    test(`${row.name}: ${row.kind === 'parent' ? 'takes one thing out of another' : 'not a delete of a thing'}, keeps its own answer`, async () => {
      const { where } = await sent(row)
      const e = routeOf(where)
      assert.ok(e, `DELETE ${where} is not a route the API has`)
      assert.equal(e!.kind, row.kind, `DELETE ${e!.path} is "${e!.kind}" in the table`)
    })
  }

  for (const row of NO_ROUTE) {
    test(`${row.name}: the API has no such route (known)`, async () => {
      const { where } = await sent(row)
      assert.equal(routeOf(where), undefined, `DELETE ${where} is a route now: move this row to where it belongs`)
    })
  }
})

describe('no function that sends a DELETE is left out', () => {
  // Read every function in src/api that sends a DELETE straight out of the source.
  const found = new Map<string, string>() // name in the source → its declared return type
  const dir = path.join(__dirname, '..', 'src', 'api')
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.ts') && n !== 'http.ts')) {
    const sf = ts.createSourceFile(f, fs.readFileSync(path.join(dir, f), 'utf8'), ts.ScriptTarget.Latest, true)
    const visit = (node: ts.Node, names: string[]) => {
      if (ts.isModuleDeclaration(node)) {
        if (node.body) ts.forEachChild(node.body, (c) => visit(c, [...names, node.name.text]))
        return
      }
      if (ts.isFunctionDeclaration(node) && node.name && node.body) {
        const body = node.body.getText(sf)
        if (/\b(del|httpDel)\s*(<[^(]*>)?\(/.test(body) || /method:\s*['"]DELETE['"]/.test(body)) {
          found.set([...names, node.name.text].join('.'), node.type ? node.type.getText(sf).replace(/\s+/g, ' ') : '')
        }
        return
      }
      ts.forEachChild(node, (c) => visit(c, names))
    }
    visit(sf, [])
  }
  const nameOf = (r: Row) => r.fn || r.name

  test('each has a row', () => {
    const rows = new Set([...DELETES, ...NOT_DELETES].map(nameOf))
    assert.ok(found.size >= 60, `read only ${found.size} functions out of src/api: the reader is broken`)
    assert.deepEqual([...found.keys()].filter((n) => !rows.has(n)), [], 'these send a DELETE and have no row in test/deleteContract.test.ts')
    assert.deepEqual([...rows].filter((n) => !found.has(n)), [], 'these rows name a function that sends no DELETE (renamed or removed?)')
  })

  test('a function that deletes a thing declares Deleted; the others do not', () => {
    for (const r of DELETES) assert.match(found.get(nameOf(r)) || '', /^Promise<Deleted\b/, `${r.name} returns ${found.get(nameOf(r))}`)
    for (const r of NOT_DELETES) assert.doesNotMatch(found.get(nameOf(r)) || '', /\bDeleted\b/, `${r.name} returns ${found.get(nameOf(r))}`)
  })

  test('the table is the API\'s: every entry has a kind, and each address is there once', () => {
    assert.ok(table.length >= 90)
    assert.deepEqual(table.filter((e) => !['delete', 'parent', 'other'].includes(e.kind)), [])
    const shapes = table.map((e) => e.path.replace(/:[A-Za-z_]\w*/g, ':x'))
    assert.deepEqual(shapes.filter((s, i) => shapes.indexOf(s) !== i), [])
  })
})
