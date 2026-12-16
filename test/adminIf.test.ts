import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { products } from '../src/api/products'
import { app } from '../src/api/appObjects'
import { bookings } from '../src/api/bookings'
import { ai } from '../src/api/ai'
import { SmartlinksApiError } from '../src/types/error'

// x.adminIf(isAdmin): the admin functions when isAdmin is true, the public ones when it is false. It sends no
// request, so these checks need no API: they look at which functions come back.

describe('adminIf picks the admin functions or the public ones', () => {
  test('true is the namespace\'s .admin, false is the namespace\'s own functions', () => {
    assert.equal(products.adminIf(true), products.admin)
    assert.equal(products.adminIf(false).get, products.get)
    assert.equal(products.adminIf(false).list, products.list)
    assert.equal(products.adminIf(false), products.adminIf(false))
    assert.equal(products.admin.get, products.admin.get)
    assert.equal(products.get, products.get)
    assert.equal(app.records.admin.list, app.records.admin.list)
    assert.equal(bookings.slots.list, bookings.slots.list)
  })

  test('anything but true or false throws, naming the namespace and the direct calls', () => {
    for (const bad of [undefined, null, 'true', 1, 0]) {
      assert.throws(() => (products.adminIf as any)(bad), (e: any) => {
        assert.ok(e instanceof TypeError)
        assert.match(e.message, /products\.adminIf\(isAdmin\) takes true or false/)
        assert.match(e.message, /products\.admin\.<function>/)
        return true
      })
    }
  })

  test('a function only the admin side has: an admin gets it, anyone else is refused by name, and nothing is sent', async () => {
    const realFetch = globalThis.fetch
    let sent = 0
    globalThis.fetch = (async () => { sent++; throw new Error('no request expected') }) as any
    try {
      // The types allow only what both sides have, so this is code whose types aren't checked.
      const loose = products.adminIf(false) as any
      assert.equal(typeof loose.update, 'function')
      const refused = loose.update('p1', { collectionId: 'c1', name: 'x' })
      assert.ok(refused instanceof Promise, 'it rejects, as the call itself would')
      await assert.rejects(refused, (e: any) => {
        assert.ok(e instanceof SmartlinksApiError)
        assert.equal(e.statusCode, 403)
        assert.equal(e.errorCode, 'ADMIN_REQUIRED')
        assert.equal(e.isAuthError(), true)
        assert.deepEqual(e.details, { function: 'products.admin.update', sent: false })
        assert.match(e.message, /products\.admin\.update needs an admin sign-in/)
        return true
      })
      await assert.rejects((app.records.adminIf(false) as any).remove('r1', { collectionId: 'c1', appId: 'a' }), (e: any) => e.errorCode === 'ADMIN_REQUIRED' && e.details.function === 'app.records.admin.remove')
      await assert.rejects((ai.sessions.adminIf(false) as any).stats({ collectionId: 'c1' }), (e: any) => e.errorCode === 'ADMIN_REQUIRED' && e.details.function === 'ai.sessions.admin.stats')
      assert.equal(sent, 0)
      // A name neither side has is still nothing at all.
      assert.equal(loose.noSuchFunction, undefined)
      // For an admin it is the function itself.
      assert.equal((products.adminIf(true) as any).update, products.admin.update)
    } finally { globalThis.fetch = realFetch }
  })
})
