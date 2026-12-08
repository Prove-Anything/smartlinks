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
  { name: 'ai.sessions.remove', fn: 'aiInternal.sessions.remove', call: () => SL.ai.sessions.remove(C, 's1') },
  { name: 'ai.public.clearSession', fn: 'aiInternal.publicClient.clearSession', call: () => SL.ai.public.clearSession(C, 's1') },
  { name: 'ai.public.sessions.remove', fn: 'aiInternal.publicClient.sessions.remove', call: () => SL.ai.public.sessions.remove(C, 's1') },
  { name: 'userAppData.remove', call: () => SL.userAppData.remove('a1', 'd1') },
  { name: 'appConfiguration.removeConfig', call: () => SL.appConfiguration.removeConfig({ collectionId: C, appId: 'a1', admin: true }) },
  { name: 'appConfiguration.removeConfig (a product)', fn: 'appConfiguration.removeConfig', call: () => SL.appConfiguration.removeConfig({ collectionId: C, productId: 'p1', appId: 'a1', admin: true }) },
  { name: 'appConfiguration.removeDataItem', call: () => SL.appConfiguration.removeDataItem({ collectionId: C, appId: 'a1', itemId: 'd1', admin: true }) },
  { name: 'appConfiguration.removeDataItem (a product)', fn: 'appConfiguration.removeDataItem', call: () => SL.appConfiguration.removeDataItem({ collectionId: C, productId: 'p1', appId: 'a1', itemId: 'd1', admin: true }) },
  { name: 'appConfiguration.removeDataItem (a batch)', fn: 'appConfiguration.removeDataItem', call: () => SL.appConfiguration.removeDataItem({ collectionId: C, productId: 'p1', batchId: 'b1', appId: 'a1', itemId: 'd1', admin: true }) },
  { name: 'appConfiguration.removeDataItem (a variant)', fn: 'appConfiguration.removeDataItem', call: () => SL.appConfiguration.removeDataItem({ collectionId: C, productId: 'p1', variantId: 'v1', appId: 'a1', itemId: 'd1', admin: true }) },
  { name: 'app.cases.remove', call: () => SL.app.cases.remove(C, 'a1', 'x1', true) },
  { name: 'app.threads.remove', call: () => SL.app.threads.remove(C, 'a1', 'x1', true) },
  { name: 'app.records.remove', call: () => SL.app.records.remove(C, 'a1', 'x1', true) },
  { name: 'asset.remove', call: () => SL.asset.remove({ assetId: 'as1', scope: { type: 'collection', collectionId: C } }) },
  { name: 'asset.removeAdmin', call: () => SL.asset.removeAdmin({ collectionId: C, assetId: 'as1' }) },
  { name: 'attestation.remove', call: () => SL.attestation.remove(C, 'p1', 'pr1', 'at1') },
  { name: 'authKit.removeAccount', call: () => SL.authKit.removeAccount('kit1', 'pw', 'DELETE') },
  { name: 'authKit.removeMfaFactor', call: () => SL.authKit.removeMfaFactor('kit1', 'totp' as any, 'pw') },
  { name: 'authKit.revokeTrustedDevice', call: () => SL.authKit.revokeTrustedDevice('kit1', 'd1') },
  { name: 'authKit.removeSecret', call: () => SL.authKit.removeSecret(C, 'kit1', 'google') },
  { name: 'authKit.remove', call: () => SL.authKit.remove(C, 'kit1') },
  { name: 'batch.remove', call: () => SL.batch.remove(C, 'p1', 'b1') },
  { name: 'bookings.slots.remove', call: () => SL.bookings.slots.remove(C, 'a1', 's1') },
  { name: 'bookings.blocks.remove', call: () => SL.bookings.blocks.remove(C, 'a1', 'b1') },
  { name: 'broadcasts.remove', call: () => SL.broadcasts.remove(C, 'b1') },
  { name: 'claimSet.remove', call: () => SL.claimSet.remove('12', C) },
  { name: 'claimSet.remove (your own set)', fn: 'claimSet.remove', call: () => SL.claimSet.remove('12') },
  { name: 'collection.remove', call: () => SL.collection.remove(C) },
  { name: 'conditions.remove', call: () => SL.conditions.remove(C, 'cond1') },
  { name: 'contact.remove', call: () => SL.contact.remove(C, 'ct1') },
  { name: 'containers.remove', call: () => SL.containers.remove(C, 'box1') },
  { name: 'crate.remove', call: () => SL.crate.remove(C, 'cr1') },
  { name: 'facets.remove', call: () => SL.facets.remove(C, 'colour') },
  { name: 'facets.removeValue', call: () => SL.facets.removeValue(C, 'colour', 'red') },
  { name: 'files.remove', call: () => SL.files.remove(C, 'f1') },
  { name: 'form.remove', call: () => SL.form.remove(C, 'f1') },
  { name: 'integrations.removeFlow', call: () => SL.integrations.removeFlow(C, 'fl1') },
  { name: 'interactions.remove', call: () => SL.interactions.remove(C, 'i1') },
  { name: 'journeys.remove', call: () => SL.journeys.remove(C, 'j1') },
  { name: 'knowledge.removeSet', call: () => SL.knowledge.removeSet(C, 'faq') },
  { name: 'knowledge.removeSource', call: () => SL.knowledge.removeSource(C, 'src1') },
  { name: 'lots.remove', call: () => SL.lots.remove(C, 'l1') },
  { name: 'loyalty.remove', call: () => SL.loyalty.remove(C, 'sch1') },
  { name: 'loyalty.removeEarningRule', call: () => SL.loyalty.removeEarningRule(C, 'sch1', 'r1') },
  { name: 'order.remove', call: () => SL.order.remove(C, 'o1') },
  { name: 'products.remove', call: () => SL.products.remove(C, 'p1') },
  { name: 'proof.remove', call: () => SL.proof.remove(C, 'p1', 'pr1') },
  { name: 'secrets.removeOwn', call: () => SL.secrets.removeOwn(C, 'stripe', { appId: 'a1' }) },
  { name: 'secrets.remove', call: () => SL.secrets.remove(C, 'ref1') },
  { name: 'segments.remove', call: () => SL.segments.remove(C, 'seg1') },
  { name: 'serviceAccounts.remove', call: () => SL.serviceAccounts.remove(C, 'sa1') },
  { name: 'shop.admin.removePrice', call: () => SL.shop.admin.removePrice(C, 'pr1') },
  { name: 'subscriptions.admin.removePlan', call: () => SL.subscriptions.admin.removePlan(C, 'gold') },
  { name: 'subscriptions.admin.removePrice', call: () => SL.subscriptions.admin.removePrice(C, 'pr1') },
  { name: 'tags.remove', call: () => SL.tags.remove(C, 't1') },
  { name: 'template.remove', call: () => SL.template.remove(C, 'tpl1') },
  { name: 'userGroups.remove', call: () => SL.userGroups.remove(C, 'g1') },
  { name: 'variant.remove', call: () => SL.variant.remove(C, 'p1', 'v1') },
]

// Functions that send a DELETE and do not delete a thing: they keep an answer of their own.
const NOT_DELETES: (Row & { kind: 'parent' | 'other' })[] = [
  { name: 'app.threads.removeReply', kind: 'parent', call: () => SL.app.threads.removeReply(C, 'a1', 't1', 'r1') },
  { name: 'claimSet.ranges.removeMember', kind: 'parent', call: () => SL.claimSet.ranges.removeMember({ collectionId: C }, '12', 'g1', 'abc') },
  { name: 'claimSet.ranges.removeMember (a partner)', fn: 'claimSet.ranges.removeMember', kind: 'parent', call: () => SL.claimSet.ranges.removeMember({ partnerId: 'pt1' }, '12', 'g1', 'abc') },
  { name: 'order.removeItems', kind: 'parent', call: () => SL.order.removeItems(C, 'o1', { itemIds: ['i1'] }) },
  { name: 'userGroups.removeMember', kind: 'parent', call: () => SL.userGroups.removeMember(C, 'g1', 'u1') },
  { name: 'collection.releaseDomain', kind: 'other', call: () => SL.collection.releaseDomain(C, 'id.acme.com') },
  { name: 'containers.removeItems', kind: 'other', call: () => SL.containers.removeItems(C, 'box1', { ids: ['i1'] }) },
  { name: 'integrations.cancelLogging', kind: 'other', call: () => SL.integrations.cancelLogging(C, 'conn1') },
  { name: 'payments.admin.cancelSetupRequest', kind: 'other', call: () => SL.payments.admin.cancelSetupRequest(C) },
  { name: 'proof.revokeGrant', kind: 'other', call: () => SL.proof.revokeGrant(C, 'p1', 'pr1', 'gr1') },
  { name: 'serviceAccounts.removeFrom', kind: 'other', call: () => SL.serviceAccounts.removeFrom(C, 'sa1', 'c2') },
  // The route is in the table as "other": it does not delete, and fails on every call (a server fault).
  { name: 'userAppData.removeConfig', kind: 'other', call: () => SL.userAppData.removeConfig('a1') },
]

// Ways of calling a delete function that the API has no route for: the call is a 404. Known, and
// written down so that it is seen; a row here fails once the API gains the route (move it up then).
const NO_ROUTE: Row[] = [
  { name: 'asset.remove (a product\'s asset)', fn: 'asset.remove', call: () => SL.asset.remove({ assetId: 'as1', scope: { type: 'product', collectionId: C, productId: 'p1' } }) },
  { name: 'asset.remove (an item\'s asset)', fn: 'asset.remove', call: () => SL.asset.remove({ assetId: 'as1', scope: { type: 'proof', collectionId: C, productId: 'p1', proofId: 'pr1' } }) },
  { name: 'app.cases.remove (not as an admin)', fn: 'app.cases.remove', call: () => SL.app.cases.remove(C, 'a1', 'x1') },
  { name: 'app.threads.remove (not as an admin)', fn: 'app.threads.remove', call: () => SL.app.threads.remove(C, 'a1', 'x1') },
  { name: 'app.records.remove (not as an admin)', fn: 'app.records.remove', call: () => SL.app.records.remove(C, 'a1', 'x1') },
  { name: 'app.threads.removeReply (as an admin)', fn: 'app.threads.removeReply', call: () => SL.app.threads.removeReply(C, 'a1', 't1', 'r1', true) },
  { name: 'appConfiguration.removeConfig (not as an admin)', fn: 'appConfiguration.removeConfig', call: () => SL.appConfiguration.removeConfig({ collectionId: C, appId: 'a1' }) },
  { name: 'appConfiguration.removeConfig (a batch)', fn: 'appConfiguration.removeConfig', call: () => SL.appConfiguration.removeConfig({ collectionId: C, productId: 'p1', batchId: 'b1', appId: 'a1', admin: true }) },
  { name: 'appConfiguration.removeConfig (a variant)', fn: 'appConfiguration.removeConfig', call: () => SL.appConfiguration.removeConfig({ collectionId: C, productId: 'p1', variantId: 'v1', appId: 'a1', admin: true }) },
  { name: 'appConfiguration.removeDataItem (not as an admin)', fn: 'appConfiguration.removeDataItem', call: () => SL.appConfiguration.removeDataItem({ collectionId: C, appId: 'a1', itemId: 'd1' }) },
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
