import { test } from 'node:test'
import assert from 'node:assert/strict'

// An outside developer's app is at an address of its own. The frame helper opens it there even when the host
// saved the old address, and passes on what a frame from another address may not ask for by itself.

const { IframeResponder } = require('../src/iframeResponder')
const { currentAppUrl } = require('../src/utils/appAddress')

const OLD = 'https://smartlinks.app/apps/acme--warranty/stable/#/'
const OWN = 'https://acme--warranty.smartlinks.host/stable/#/'

function frame(allow: string | null = null) {
  const attrs: Record<string, string | null> = { allow }
  return { style: {}, attrs, getAttribute: (k: string) => attrs[k] ?? null, setAttribute: (k: string, v: string) => { attrs[k] = v } }
}
async function open(options: Record<string, unknown>, f = frame()) {
  ;(globalThis as any).window = { location: { href: 'https://site.example/' }, addEventListener() {}, removeEventListener() {} }
  const r = new IframeResponder({ collectionId: 'c1', appId: 'acme--warranty', ...options })
  const src: string = await r.attach(f)
  r.destroy()
  return { src, f }
}

test('only an outside app at its old address changes', () => {
  assert.equal(currentAppUrl(OLD), OWN)
  assert.equal(currentAppUrl('https://smartlinks.app/apps/acme--warranty'), 'https://acme--warranty.smartlinks.host')
  for (const same of [OWN, 'https://smartlinks.app/apps/core-crm/stable/#/', 'https://smartlinks.app/apps/faq/stable/?x=a--b', 'https://warranty.lovable.app/', 'http://localhost:5173']) {
    assert.equal(currentAppUrl(same), same)
  }
})

test('the frame opens at the new address, with its path and context, from either source', async () => {
  const given = await open({ appUrl: OLD, initialPath: '/claims' })
  assert.match(given.src, /^https:\/\/acme--warranty\.smartlinks\.host\/stable\/#\/claims\?.*collectionId=c1/)
  const listed = await open({ cache: { apps: [{ id: 'acme--warranty', publicIframeUrl: OLD }] } })
  assert.ok(listed.src.startsWith(`${OWN}?`))
})

test("the frame may ask for the camera and the like, unless the host chose for itself", async () => {
  const { f } = await open({ appUrl: OWN })
  assert.match(String(f.attrs.allow), /camera; microphone; geolocation/)
  const own = await open({ appUrl: OWN }, frame('fullscreen'))
  assert.equal(own.f.attrs.allow, 'fullscreen')
})
