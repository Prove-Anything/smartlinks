import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { app } from '../src/api/appObjects'
import { bookings } from '../src/api/bookings'
import { contacts } from '../src/api/contact'

// Public identity (prove server/docs/design/public-identity.md): a public create made without a sign-in may
// need a bot check. The page passes the widget's answer as `botCheckToken`; the SDK sends it as the
// X-Bot-Check header (server/services/publicCreate/abuse.js botCheckToken) and never in the body, so it can't
// end up stored on a record, thread, case, booking or contact.

describe('public identity: the bot-check answer', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any; headers: Record<string, string> }[]

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const h = new Headers(init.headers || {})
      const headers: Record<string, string> = {}
      h.forEach((v, k) => { headers[k] = v })
      calls.push({ method: (init.method || 'GET').toUpperCase(), url: String(url), body: init.body ? JSON.parse(init.body) : undefined, headers })
      return new Response(JSON.stringify({ ok: true, id: 'x1', contactId: 'ct1' }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const where = { collectionId: 'c1', appId: 'a1' }

  const creates: [string, (token?: string) => Promise<unknown>, string][] = [
    ['app.records.create', (t) => app.records.create({ ...where, data: { a: 1 }, botCheckToken: t }), '/records'],
    ['app.threads.create', (t) => app.threads.create({ ...where, title: 'Hi', botCheckToken: t }), '/threads'],
    ['app.threads.reply', (t) => app.threads.reply('t1', { ...where, text: 'Hello', botCheckToken: t } as any), '/threads/t1/reply'],
    ['app.cases.create', (t) => app.cases.create({ ...where, data: { a: 1 }, botCheckToken: t }), '/cases'],
    ['bookings.create', (t) => bookings.create({ ...where, slotId: 's1', botCheckToken: t } as any), '/bookings'],
    ['bookings.checkout', (t) => bookings.checkout({ ...where, slotId: 's1', successUrl: 'https://x.test/ok', cancelUrl: 'https://x.test/no', botCheckToken: t } as any), '/bookings/checkout'],
    ['contacts.upsert', (t) => contacts.upsert({ collectionId: 'c1', email: 'sam@example.test', botCheckToken: t }), '/public/collection/c1/contact'],
  ]

  for (const [name, call, path] of creates) {
    test(`${name}: sent as X-Bot-Check, never in the body`, async () => {
      await call('tok-123')
      assert.equal(last().method, 'POST')
      assert.ok(last().url.includes('/public/'), last().url)
      assert.ok(last().url.endsWith(path), `${last().url} ends with ${path}`)
      assert.equal(last().headers['x-bot-check'], 'tok-123')
      assert.ok(!('botCheckToken' in (last().body || {})), JSON.stringify(last().body))

      await call(undefined)
      assert.equal(last().headers['x-bot-check'], undefined)
      assert.ok(!('botCheckToken' in (last().body || {})))
    })
  }

  test('the contact step sends only what the visitor typed', async () => {
    await contacts.upsert({ collectionId: 'c1', email: 'sam@example.test', firstName: 'Sam', customFields: { team: 'blue' } })
    assert.deepEqual(last().body, { email: 'sam@example.test', firstName: 'Sam', customFields: { team: 'blue' } })
  })
})
