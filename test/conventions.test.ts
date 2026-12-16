import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as ts from 'typescript'

// Every function the SDK exports keeps to docs/conventions.md (scripts/conventions.mjs), or is on the list
// of exceptions in test/fixtures/conventions-exceptions.json with its reason. New work that breaks a rule
// fails here; so does an entry for something that no longer breaks its rule, so the list stays the true
// backlog. `npm run conventions` prints what is left to fix, by family.

// The runner transpiles tests to CJS, which would turn import() into require(): keep it a real import.
const importESM = new Function('u', 'return import(u)') as (u: string) => Promise<any>
const load = importESM(pathToFileURL(path.resolve(__dirname, '../scripts/conventions.mjs')).href)

const fn = (p: string, params: Array<Partial<{ name: string; object: boolean; props: string[]; flags: string[]; callback: boolean }>> = [], returnsMany = false) => {
  const parts = p.split('.')
  return {
    path: p, ns: parts.slice(0, -1).join('.'), fn: parts[parts.length - 1], returnsMany,
    params: params.map((x) => ({ name: x.name ?? 'x', optional: false, object: !!x.object, props: new Set(x.props ?? []), flags: new Set(x.flags ?? []), callback: !!x.callback })),
  }
}

describe('the SDK keeps to its conventions', () => {
  test('nothing breaks a rule that is not on the list, and nothing on the list is fixed already', async () => {
    const { breachesOf, readFunctions, readExceptions, compare } = await load
    const { fresh, stale } = compare(breachesOf(readFunctions(ts)), readExceptions())
    const say = (x: any) => `${x.rule}: ${x.name}${x.detail ? ` (${x.detail})` : ''}`
    assert.deepEqual(fresh.map(say), [], 'These break a rule in docs/conventions.md. Follow the rule, or add them to test/fixtures/conventions-exceptions.json with a reason.')
    assert.deepEqual(stale.map(say), [], 'These keep to the rules now. Take them off the list: npm run conventions -- --refresh')
  })

  test('every exception names a rule, says whether it is allowed or to fix, and why', async () => {
    const { readExceptions, RULES } = await load
    const entries = readExceptions()
    assert.ok(entries.length > 0)
    for (const e of entries) {
      assert.ok(e.rule in RULES, `${e.name}: no rule called ${e.rule}`)
      assert.ok(e.status === 'allowed' || e.status === 'to-fix', `${e.name}: status ${e.status}`)
      assert.ok(typeof e.reason === 'string' && e.reason.length > 0, `${e.name}: no reason`)
      if (e.status === 'allowed') assert.notEqual(e.reason, 'Not decided yet.', `${e.name}: allowed needs its reason`)
    }
  })
})

describe('each rule finds what it is for', () => {
  // Each test looks at its own family; the synthetic functions don't all keep to the others.
  const rulesOf = async (fns: any[], family?: string) => {
    const { breachesOf, RULES } = await load
    return breachesOf(fns).filter((b: any) => !family || RULES[b.rule].family === family).map((b: any) => `${b.rule} ${b.name}`).sort()
  }

  test('a namespace of stored things is plural; `admin` groups are not namespaces of their own', async () => {
    assert.deepEqual(await rulesOf([fn('order.get', [{ name: 'collectionId' }, { name: 'orderId' }]), fn('orders.admin.list', [{ name: 'collectionId' }])], 'names'), ['plural-namespace order'])
  })

  test('a verb that says the same as a standard one, and a `get` that returns many', async () => {
    assert.deepEqual(await rulesOf([
      fn('orders.fetch', [{ name: 'collectionId' }]),
      fn('orders.lookupSN', [{ name: 'collectionId' }]),
      fn('orders.getAll', [{ name: 'collectionId' }], true),
      fn('orders.list', [{ name: 'collectionId' }], true),
      fn('orders.search', [{ name: 'collectionId' }, { name: 'q' }], true),
    ], 'verbs'), ['get-returns-one orders.getAll', 'standard-verb orders.fetch', 'standard-verb orders.lookupSN'])
  })

  test('`query` is the standard query and nothing else has the name', async () => {
    const standard = { name: 'params', object: true, props: ['collectionId', 'where', 'orderBy', 'groupBy', 'aggregates', 'limit'] }
    const own = { name: 'params', object: true, props: ['collectionId', 'q', 'query', 'limit'] }
    assert.deepEqual(await rulesOf([
      fn('proofs.query', [standard], true), fn('proofs.queryFields', [{ name: 'params', object: true, props: ['collectionId'] }]),
      fn('orders.query', [own], true),                 // its own body
      fn('contacts.query', [standard], true),          // no queryFields beside it
      fn('products.standardQuery', [standard], true),  // the standard query under another name
      fn('comms.queryByUser', [own], true),            // `query` in the name
      fn('products.search', [own], true),
    ], 'verbs'), ['query-is-standard comms.queryByUser', 'query-is-standard contacts.query', 'query-is-standard orders.query', 'query-is-standard products.standardQuery'])
  })

  test('one positional argument, the thing\'s own id; everything else named in one object', async () => {
    assert.deepEqual(await rulesOf([
      fn('orders.get', [{ name: 'orderId' }, { name: 'params', object: true, props: ['collectionId'] }]),
      fn('orders.list', [{ name: 'params', object: true, props: ['collectionId', 'limit'] }]),
      fn('orders.update', [{ name: 'collectionId' }, { name: 'orderId' }, { name: 'body', object: true }]),
      fn('orders.cancel', [{ name: 'params', object: true }, { name: 'orderId' }]),
      fn('orders.create', [{ name: 'collectionId' }, { name: 'body', object: true, props: ['productId'] }]),
      fn('orders.search', [{ name: 'params', object: true }, { name: 'opts', object: true }]),
      fn('orders.remove', [{ name: 'orderId' }]),
    ], 'arguments'), ['no-parent-positional orders.create', 'one-object orders.search', 'one-positional orders.cancel', 'one-positional orders.update'])
  })

  test('a listener takes one object and then the function to call; only an `on…` function may', async () => {
    const { breachesOf } = await load
    const rulesOf = (f: any) => breachesOf([f]).filter((b: any) => b.name === f.path).map((b: any) => b.rule)
    const obj = { name: 'params', object: true, props: ['collectionId'] }
    const cb = { name: 'onChange', callback: true }
    assert.deepEqual(rulesOf(fn('realtime.onChange', [obj, cb])), [])
    assert.deepEqual(rulesOf(fn('realtime.onActivity', [cb])), [])
    // The SDK 2 shape: a scope, a filter and the function.
    assert.deepEqual(rulesOf(fn('realtime.onChange', [obj, { name: 'filter', object: true, props: ['type'] }, cb])), ['one-object'])
    // A function passed to anything that is not a listener is still a positional argument.
    assert.deepEqual(rulesOf(fn('things.watch', [obj, cb])), ['one-positional'])
  })

  test('an admin flag, option or suffix; an `admin` block of data is not a flag', async () => {
    assert.deepEqual(await rulesOf([
      fn('orders.get', [{ name: 'collectionId' }, { name: 'orderId' }, { name: 'admin' }]),
      fn('orders.list', [{ name: 'collectionId' }, { name: 'opts', object: true, props: ['admin'], flags: ['admin'] }]),
      fn('orders.removeAdmin', [{ name: 'collectionId' }, { name: 'orderId' }]),
      fn('orders.create', [{ name: 'collectionId' }, { name: 'body', object: true, props: ['admin', 'data'] }]),
    ], 'admin'), ['no-admin-flag orders.get', 'no-admin-flag orders.list', 'no-admin-flag orders.removeAdmin'])
  })

  test('no `public…` function and no `public` namespace: the plain call is the public one', async () => {
    assert.deepEqual(await rulesOf([
      fn('orders.publicList', [{ name: 'params', object: true, props: ['collectionId'] }]),
      fn('ai.public.run', [{ name: 'params', object: true, props: ['collectionId'] }]),
      fn('orders.list', [{ name: 'params', object: true, props: ['collectionId'] }]),
      fn('orders.publish', [{ name: 'params', object: true, props: ['collectionId'] }]),
    ], 'admin'), ['no-public-name ai.public', 'no-public-name orders.publicList'])
  })

  test('a namespace whose `.admin` shares functions with its public ones has `adminIf`, and no other does', async () => {
    const id = [{ name: 'orderId' }, { name: 'params', object: true, props: ['collectionId'] }]
    assert.deepEqual(await rulesOf([
      fn('orders.get', id), fn('orders.admin.get', id),
      fn('carts.get', id), fn('carts.admin.get', id), fn('carts.adminIf', [{ name: 'isAdmin' }]),
      fn('tills.admin.open', id),
      fn('tills.adminIf', [{ name: 'isAdmin' }]),
    ], 'admin'), ['admin-switch orders', 'admin-switch tills.adminIf'])
  })
})
