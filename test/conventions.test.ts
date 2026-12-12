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

const fn = (p: string, params: Array<Partial<{ name: string; object: boolean; props: string[]; flags: string[] }>> = [], returnsMany = false) => {
  const parts = p.split('.')
  return {
    path: p, ns: parts.slice(0, -1).join('.'), fn: parts[parts.length - 1], returnsMany,
    params: params.map((x) => ({ name: x.name ?? 'x', optional: false, object: !!x.object, props: new Set(x.props ?? []), flags: new Set(x.flags ?? []) })),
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
  const rulesOf = async (fns: any[]) => {
    const { breachesOf } = await load
    return breachesOf(fns).map((b: any) => `${b.rule} ${b.name}`).sort()
  }

  test('a namespace of stored things is plural; `admin` groups are not namespaces of their own', async () => {
    assert.deepEqual(await rulesOf([fn('order.get', [{ name: 'collectionId' }, { name: 'orderId' }]), fn('orders.admin.list', [{ name: 'collectionId' }])]), ['plural-namespace order'])
  })

  test('a verb that says the same as a standard one, and a `get` that returns many', async () => {
    assert.deepEqual(await rulesOf([
      fn('orders.fetch', [{ name: 'collectionId' }]),
      fn('orders.lookupSN', [{ name: 'collectionId' }]),
      fn('orders.getAll', [{ name: 'collectionId' }], true),
      fn('orders.list', [{ name: 'collectionId' }], true),
      fn('orders.search', [{ name: 'collectionId' }, { name: 'q' }], true),
    ]), ['get-returns-one orders.getAll', 'standard-verb orders.fetch', 'standard-verb orders.lookupSN'])
  })

  test('ids first and on their own; at most a body and options after them', async () => {
    assert.deepEqual(await rulesOf([
      fn('orders.update', [{ name: 'orderId' }, { name: 'body', object: true }, { name: 'collectionId' }]),
      fn('orders.list', [{ name: 'opts', object: true, props: ['collectionId', 'limit'] }]),
      fn('orders.move', [{ name: 'collectionId' }, { name: 'orderId' }, { name: 'to' }, { name: 'when' }, { name: 'opts' }]),
      fn('orders.create', [{ name: 'collectionId' }, { name: 'body', object: true, props: ['productId'] }, { name: 'opts', object: true }]),
    ]), ['few-arguments orders.move', 'ids-first orders.update', 'ids-positional orders.list'])
  })

  test('an admin flag, option or suffix; an `admin` block of data is not a flag', async () => {
    assert.deepEqual(await rulesOf([
      fn('orders.get', [{ name: 'collectionId' }, { name: 'orderId' }, { name: 'admin' }]),
      fn('orders.list', [{ name: 'collectionId' }, { name: 'opts', object: true, props: ['admin'], flags: ['admin'] }]),
      fn('orders.removeAdmin', [{ name: 'collectionId' }, { name: 'orderId' }]),
      fn('orders.create', [{ name: 'collectionId' }, { name: 'body', object: true, props: ['admin', 'data'] }]),
    ]), ['no-admin-flag orders.get', 'no-admin-flag orders.list', 'no-admin-flag orders.removeAdmin'])
  })
})
