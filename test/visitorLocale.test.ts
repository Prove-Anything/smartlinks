import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import * as i18n from '../src/i18n'
import { pageLocale, formatMinor } from '../src/utils/money'

// Dates and numbers use the visitor's region when it belongs to the page's language.

let nav: PropertyDescriptor | undefined
let doc: PropertyDescriptor | undefined
const put = (name: 'navigator' | 'document', d?: PropertyDescriptor) => {
  if (d) Object.defineProperty(globalThis, name, d)
  else delete (globalThis as any)[name]
}
const setNavigator = (value: unknown) => put('navigator', { value, configurable: true, writable: true })
const browser = (...languages: string[]) => setNavigator({ language: languages[0], languages })
const page = (lang: string | null) => put('document', {
  value: { baseURI: 'https://smartlinks.app/p/c1', documentElement: { getAttribute: () => lang, setAttribute() {} } },
  configurable: true,
  writable: true,
})

const words = { total: 'Total {{n}}' }
const start = (language: string) => i18n.init({ language, catalogs: { en: words, [language]: words } })

// Built from local parts, so the day is the same in every time zone.
const june = new Date(2027, 5, 1, 11, 0)
const numeric = { day: '2-digit', month: '2-digit', year: 'numeric' } as const
const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, ' ')

// The suite's files share one process, so the hooks stay inside this describe: at the top level they would
// run around every other file's tests too, and take away the page those tests set up.
describe("the visitor's region", () => {
  beforeEach(() => {
    nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
    doc = Object.getOwnPropertyDescriptor(globalThis, 'document')
    i18n._reset()
    put('document')
  })
  afterEach(() => {
    i18n._reset()
    put('navigator', nav)
    put('document', doc)
  })

  test('page en + browser en-GB: UK dates', async () => {
    browser('en-GB', 'en-US', 'en')
    await start('en')
    assert.equal(i18n.format.date(june, numeric), '01/06/2027')
    assert.equal(i18n.format.date(june), '1 Jun 2027')
    assert.equal(i18n.format.dateTime(june), '1 Jun 2027, 11:00')
    assert.equal(i18n.language(), 'en') // the language itself is unchanged
  })

  test('page en + browser en-US: American dates, as before', async () => {
    browser('en-US')
    await start('en')
    assert.equal(i18n.format.date(june, numeric), '06/01/2027')
  })

  test('page de + browser en-GB: stays German', async () => {
    browser('en-GB', 'en')
    await start('de')
    assert.equal(i18n.format.date(june, numeric), '01.06.2027')
    assert.equal(i18n.format.number(1299.5), '1.299,5')
  })

  test('a later browser language counts: page de + browser en-GB, de-CH writes Swiss numbers', async () => {
    browser('en-GB', 'de-CH')
    await start('de')
    assert.equal(i18n.format.number(1299.5), new Intl.NumberFormat('de-CH').format(1299.5))
    assert.notEqual(i18n.format.number(1299.5), '1.299,5')
  })

  test('page fr-CA stays fr-CA', async () => {
    browser('fr-FR', 'fr')
    await start('fr-CA')
    assert.equal(i18n.format.date(june, numeric), new Intl.DateTimeFormat('fr-CA', numeric).format(june))
    assert.notEqual(i18n.format.date(june, numeric), new Intl.DateTimeFormat('fr-FR', numeric).format(june))
  })

  test('Chinese: the region counts only for the same script', () => {
    const region = (lang: string, ...languages: string[]) => { browser(...languages); page(lang); return pageLocale() }
    assert.equal(region('zh-Hans', 'zh-CN'), 'zh-Hans-CN')
    assert.equal(region('zh-Hans', 'zh-TW', 'zh-SG'), 'zh-Hans-SG')
    assert.equal(region('zh-Hans', 'zh-TW'), 'zh-Hans')
    assert.equal(region('zh-Hant', 'zh-HK'), 'zh-Hant-HK')
    assert.equal(region('zh', 'zh-Hant', 'zh-TW'), 'zh')
  })

  test('no navigator, or one that says nothing useful: as before', async () => {
    const cases: Record<string, unknown> = {
      'no navigator': undefined,
      'no languages': { language: undefined },
      'an empty list': { language: 'en', languages: [] },
      'not language tags': { language: 'C', languages: ['C', 'en_GB', ''] },
    }
    for (const [name, value] of Object.entries(cases)) {
      i18n._reset()
      if (value) setNavigator(value)
      else put('navigator')
      await start('en')
      assert.equal(i18n.format.date(june, numeric), '06/01/2027', name)
    }
  })

  test('only navigator.language (no list) still gives the region', async () => {
    setNavigator({ language: 'en-GB' })
    await start('en')
    assert.equal(i18n.format.date(june, numeric), '01/06/2027')
  })

  test("numbers in words match format.number, for the page's words and an app's own", async () => {
    // Indian English groups 1234567 as 12,34,567; American as 1,234,567.
    browser('en-IN')
    await start('en')
    const app = i18n.forApp({ catalogs: { en: words }, baseUrl: 'https://a.example/i18n' })
    await app.ready
    const n = 1234567
    assert.equal(i18n.format.number(n), '12,34,567')
    assert.equal(i18n.t('total', { n }), 'Total 12,34,567')
    assert.equal(app.t('total', { n }), 'Total 12,34,567')
  })

  test('money follows the region, and a language given by the caller is used as given', async () => {
    browser('de-AT')
    await start('de')
    const austrian = formatMinor(129950, 'EUR', 'de-AT')
    assert.notEqual(austrian, formatMinor(129950, 'EUR', 'de'))
    assert.equal(i18n.format.money(129950, 'EUR'), austrian)
    page('de')
    assert.equal(formatMinor(129950, 'EUR'), austrian)
    assert.equal(plain(formatMinor(129950, 'EUR', 'de')), '1.299,50 €')
  })

  test('pageLocale: a bare <html lang> takes the region, one with its own keeps it', () => {
    browser('en-GB', 'en')
    page('en')
    assert.equal(pageLocale(), 'en-GB')
    page('en-US')
    assert.equal(pageLocale(), 'en-US')
    page('de')
    assert.equal(pageLocale(), 'de')
    page(null)
    assert.equal(pageLocale(), 'en-GB') // no page language: the browser's, as before
    page('not a tag!')
    assert.equal(pageLocale(), 'not a tag!') // handed back untouched, as before
  })
})
