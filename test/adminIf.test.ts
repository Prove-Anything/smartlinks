import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { products } from '../src/api/products'
import { app } from '../src/api/appObjects'
import { bookings } from '../src/api/bookings'

// x.adminIf(isAdmin): the admin functions when isAdmin is true, the public ones when it is false. It sends no
// request, so these checks need no API: they look at which functions come back.

describe('adminIf picks the admin functions or the public ones', () => {
  test('true is the namespace\'s .admin, false is the namespace itself', () => {
    assert.equal(products.adminIf(true), products.admin)
    assert.equal(products.adminIf(false), products)
    assert.equal(products.adminIf(true).get, products.admin.get)
    assert.equal(products.adminIf(false).get, products.get)
    assert.equal(app.records.adminIf(true).list, app.records.admin.list)
    assert.equal(bookings.slots.adminIf(false).list, bookings.slots.list)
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
})
