import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

// smartlinks-upgrade (scripts/lib/upgrade.mjs): the mechanical part of moving an app to SDK 3, and the
// list of everything else. The rule under test: it changes a name only where that name IS the SDK's, and
// only where the call means the same thing afterwards.

// The runner transpiles tests to CJS, which would turn import() into require(): keep it a real import.
const importESM = new Function('u', 'return import(u)') as (u: string) => Promise<any>
const load = importESM(pathToFileURL(path.resolve(__dirname, '../scripts/lib/upgrade.mjs')).href)

let dir: string
const write = (rel: string, text: string) => { const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text) }
const read = (rel: string) => fs.readFileSync(path.join(dir, rel), 'utf8')

async function run(files: Record<string, string>, opts: { write?: boolean } = { write: true }) {
  fs.rmSync(dir, { recursive: true, force: true })
  for (const [rel, text] of Object.entries(files)) write(rel, text)
  const { upgradeApp, formatReport } = await load
  const result = upgradeApp({ dir, major: '3', write: opts.write !== false })
  return { result, report: formatReport(result, { write: opts.write !== false }) as string, work: result.work as any[] }
}

describe('smartlinks-upgrade: moving an app to SDK 3', () => {
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-upgrade-')) })
  after(() => { fs.rmSync(dir, { recursive: true, force: true }) })

  test('renames a call that only changed name, and its import with it', async () => {
    await run({ 'src/a.ts': [
      "import { product, auth } from '@proveanything/smartlinks'",
      'export const one = (c: string, id: string) => product.get(c, id)',
      "export const make = (c: string) => product.create(c, { name: 'x' })",
      '',
    ].join('\n') })
    assert.equal(read('src/a.ts'), [
      "import { products, auth } from '@proveanything/smartlinks'",
      'export const one = (c: string, id: string) => products.get(id, { collectionId: c })',
      "export const make = (c: string) => products.admin.create({ collectionId: c, name: 'x' })",
      '',
    ].join('\n'))
  })

  test("leaves Forge's preview host alone, and still finds an app's own loader", async () => {
    const loader = "import * as SL from '@proveanything/smartlinks'\nObject.assign(window, { SL })\nexport const all = (c: string) => SL.product.list(c)\n"
    const { work } = await run({ 'public/__sl/harness.js': loader, 'src/loader.ts': loader })
    assert.deepEqual(work.filter((w) => w.file.includes('__sl')), [])
    assert.equal(read('public/__sl/harness.js'), loader)
    assert.ok(work.some((w) => w.file === 'src/loader.ts' && /window\.SL/.test(w.note)), 'the app\'s own loader is no longer found')
  })

  test('never touches a local name that only looks like the SDK', async () => {
    const src = [
      "import { tags } from '@proveanything/smartlinks'",
      'type Row = { product: { get(k: string): string; name: string } }',
      'export function label(product: { name: string; get(k: string): string }, row: Row) {',
      "  return product.get('title') + product.name + row.product.get('x')",
      '}',
      'export const t = tags',
      '',
    ].join('\n')
    const { result } = await run({ 'src/b.ts': src })
    assert.equal(read('src/b.ts'), src)
    assert.equal(result.files.length, 0)
  })

  test('where the new name is already a variable in the file, the SDK is imported under another name', async () => {
    await run({ 'src/c.ts': [
      "import { product } from '@proveanything/smartlinks'",
      'export async function load(c: string) {',
      '  const products = await product.list(c)',
      '  return products',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/c.ts'), [
      "import { products as productsApi } from '@proveanything/smartlinks'",
      'export async function load(c: string) {',
      '  const products = await productsApi.list({ collectionId: c })',
      '  return products',
      '}',
      '',
    ].join('\n'))
  })

  test('an aliased import keeps its alias; SL.product is renamed in place', async () => {
    await run({
      'src/d.ts': "import { product as p } from '@proveanything/smartlinks'\nexport const x = (c: string) => p.remove(c, 'id')\n",
      'src/e.tsx': "import * as SL from '@proveanything/smartlinks'\nexport const y = (host: any, c: string) => [SL.product.get(c, '1'), host.SL.product.update(c, '1', {}), window.SL.product.refresh(c, '1')]\n",
    })
    assert.equal(read('src/d.ts'), "import { products as p } from '@proveanything/smartlinks'\nexport const x = (c: string) => p.admin.remove('id', { collectionId: c })\n")
    assert.match(read('src/e.tsx'), /SL\.products\.get\('1', \{ collectionId: c \}\), host\.SL\.products\.admin\.update\('1', \{ collectionId: c \}\), window\.SL\.products\.admin\.refresh\('1', \{ collectionId: c \}\)/)
  })

  test('a call the table says is gone is left as it is and listed, with what replaces it', async () => {
    const src = "import { product, products } from '@proveanything/smartlinks'\nexport const a = (c: string) => product.find(c, {})\nexport const b = (c: string) => product.get(c, '1')\nexport const all = products\n"
    const { work } = await run({ 'src/f.ts': src })
    // product.get moves to the `products` already imported; product.find stays for a person to change.
    assert.equal(read('src/f.ts'), "import { product, products } from '@proveanything/smartlinks'\nexport const a = (c: string) => product.find(c, {})\nexport const b = (c: string) => products.get('1', { collectionId: c })\nexport const all = products\n")
    const gone = work.filter((w) => w.kind === 'removed')
    assert.equal(gone.length, 1)
    assert.deepEqual([gone[0].name, gone[0].to, gone[0].file, gone[0].line], ['product.find', 'products.search', 'src/f.ts', 2])
  })

  test('renamed types follow their imports, type-only ones included', async () => {
    await run({ 'src/g.ts': "import { type ContactSchema, contact } from '@proveanything/smartlinks'\nexport function f(s: ContactSchema): ContactSchema[] { return [s] }\nexport const c = contact\n" })
    assert.equal(read('src/g.ts'), "import { type ContactSchemaResult, contact } from '@proveanything/smartlinks'\nexport function f(s: ContactSchemaResult): ContactSchemaResult[] { return [s] }\nexport const c = contact\n")
  })

  test('a renamed type keeps the file\'s own exported name, and is found when written without an import', async () => {
    await run({
      // re-exported straight from the SDK
      'src/a.ts': "export type { ContactSchema, Contact } from '@proveanything/smartlinks'\n",
      // imported, used and exported again
      'src/b.ts': "import type { ContactSchema } from '@proveanything/smartlinks'\nexport const one = (s: ContactSchema) => s\nexport type { ContactSchema }\n",
      // named without importing it, and through the whole SDK
      'src/c.ts': "import * as SL from '@proveanything/smartlinks'\nexport const two = (s: import('@proveanything/smartlinks').ContactSchema, t: SL.ContactSchema) => [s, t]\n",
    })
    assert.equal(read('src/a.ts'), "export type { ContactSchemaResult as ContactSchema, Contact } from '@proveanything/smartlinks'\n")
    assert.equal(read('src/b.ts'), "import type { ContactSchemaResult } from '@proveanything/smartlinks'\nexport const one = (s: ContactSchemaResult) => s\nexport type { ContactSchemaResult as ContactSchema }\n")
    assert.equal(read('src/c.ts'), "import * as SL from '@proveanything/smartlinks'\nexport const two = (s: import('@proveanything/smartlinks').ContactSchemaResult, t: SL.ContactSchemaResult) => [s, t]\n")
  })

  test('a namespace that became plural: calls, `SL.` paths and imports follow, unused imports too', async () => {
    await run({ 'src/ns.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      "import { proof, order, contacts } from '@proveanything/smartlinks'",
      "import { contact, claimSet } from '@proveanything/smartlinks'",
      "export const g = (c: string, id: string) => SL.proof.get(c, 'p', id)",
      'export const h = (c: string) => contacts.list(c)',
      'export const r = (c: string, id: string) => claimSet.ranges.list({ collectionId: c }, id)',
      '',
    ].join('\n') })
    assert.equal(read('src/ns.ts'), [
      "import * as SL from '@proveanything/smartlinks'",
      "import { proofs, orders, contacts } from '@proveanything/smartlinks'",
      "import { claimSets } from '@proveanything/smartlinks'",
      "export const g = (c: string, id: string) => SL.proofs.get(id, { collectionId: c, productId: 'p' })",
      'export const h = (c: string) => contacts.admin.list({ collectionId: c })',
      'export const r = (c: string, id: string) => claimSets.ranges.admin.list({ claimSetId: id, collectionId: c })',
      '',
    ].join('\n'))
  })

  test('drops the argument that went, only when it is the last one', async () => {
    await run({ 'src/h.ts': "import { collection, authKit } from '@proveanything/smartlinks'\nexport const a = () => collection.list(true)\nexport const b = (c: string) => authKit.list(c, true)\nexport const d = () => collection.list()\n" })
    assert.equal(read('src/h.ts'), "import { collections, authKit } from '@proveanything/smartlinks'\nexport const a = () => collections.admin.list()\nexport const b = (c: string) => authKit.admin.list({ collectionId: c })\nexport const d = () => collections.admin.list()\n")
  })

  test('lists every call to a list whose result changed, and says when it passes an option that is gone', async () => {
    const { work, report } = await run({ 'src/i.ts': [
      "import { tags, order, app } from '@proveanything/smartlinks'",
      'export const a = (c: string) => tags.list(c, { limit: 10, offset: 20 })',
      'export const b = (c: string) => order.list(c)',
      "export const q = { queryFn: tags.list }",
      "export const r = (c: string) => app.records.list(c, 'my-app')",
      '',
    ].join('\n') }, { write: false })
    const lists = work.filter((w) => w.kind === 'list')
    assert.deepEqual(lists.map((w) => [w.name, w.line, w.called, w.passes]), [
      ['tags.admin.list', 2, true, ['offset']],
      ['orders.admin.list', 3, true, []],
      ['tags.admin.list', 4, false, []],
      ['app.records.list', 5, true, []],
    ])
    assert.match(report, /line 2 `tags\.admin\.list`: was `\{ tags, limit, offset \}`; \*\*passes `offset`\*\*, which is gone/)
    assert.match(report, /## 1\. Automatic changes/)
    assert.match(report, /## The passes/)
  })

  test('an SDK 2 call whose own second argument was an object is moved, not taken for the new shape', async () => {
    await run({ 'src/u.ts': [
      "import { userAppData } from '@proveanything/smartlinks'",
      'export const a = (cfg: Record<string, unknown>) => userAppData.setConfig(\'prefs\', { ...cfg, theme: \'dark\' })',
      'export const b = () => userAppData.setConfig(\'prefs\', { theme: \'dark\' })',
      'export const c = (cfg: Record<string, unknown>) => userAppData.setConfig(\'prefs\', cfg)',
      'export const d = () => userAppData.setConfig(\'prefs\', { config: { theme: \'dark\' } })',
      '',
    ].join('\n') }, { write: true })
    const out = read('src/u.ts')
    assert.match(out, /setConfig\('prefs', \{ config: \{ \.\.\.cfg, theme: 'dark' \} \}\)/)
    assert.match(out, /setConfig\('prefs', \{ config: \{ theme: 'dark' \} \}\)\nexport const c/)
    assert.match(out, /setConfig\('prefs', \{ config: cfg \}\)/)
    assert.match(out, /export const d = \(\) => userAppData\.setConfig\('prefs', \{ config: \{ theme: 'dark' \} \}\)/)
  })

  test('the two job namespaces become one: async.* and the old jobs names move to jobs.*', async () => {
    await run({ 'src/j.ts': [
      "import { async as slAsync, jobs } from '@proveanything/smartlinks'",
      "import * as SL from '@proveanything/smartlinks'",
      "export const start = (c: string) => slAsync.enqueueAsyncJob(c, { task: 'x' })",
      'export const follow = (c: string, id: number) => SL.async.getAsyncJobStatus(c, id)',
      'export const one = (c: string, id: number) => jobs.getJob(c, id)',
      'export const recent = (c: string) => jobs.listJobs(c, { limit: 20 })',
      '',
    ].join('\n') })
    const out = read('src/j.ts')
    assert.match(out, /SL\.jobs\.admin\.status\(id, \{ collectionId: c \}\)/)
    assert.match(out, /jobs\.admin\.get\(id, \{ collectionId: c \}\)/)
    assert.match(out, /jobs\.admin\.list\(\{ collectionId: c, limit: 20 \}\)/)
    assert.match(out, /\.enqueue\(\{ collectionId: c, task: 'x' \}\)/)
    assert.doesNotMatch(out, /enqueueAsyncJob|getAsyncJobStatus|listJobs|getJob\b/)
  })

  test('a list that used to return everything is marked, with what to do; a fixed set is said to be whole', async () => {
    const { work, report } = await run({ 'src/k.ts': [
      "import { variant, facets, lots, knowledge } from '@proveanything/smartlinks'",
      'export const a = (c: string, p: string) => variant.list(c, p)',
      'export const b = (c: string) => facets.list(c)',
      "export const d = (c: string) => lots.list(c, { search: 'oak' })",
      "export const e = (c: string) => knowledge.search(c, { query: 'descale', k: 3 })",
      '',
    ].join('\n') }, { write: false })
    const lists = work.filter((w) => w.kind === 'list')
    assert.deepEqual(lists.map((w) => [w.name, w.firstPageOnly, w.paged, w.passes]), [
      ['variants.admin.list', true, true, []],
      ['facets.admin.list', false, false, []],
      ['lots.admin.list', true, true, ['search']],
      ['knowledge.admin.search', false, true, ['query', 'k']],
    ])
    assert.match(report, /line 2 `variants\.admin\.list`: was `VariantResponse\[\]`; \*\*used to return everything\*\*, now one page \(pass 4\)/)
    assert.match(report, /line 3 `facets\.admin\.list`: .*always returned whole/)
    assert.match(report, /line 4 `lots\.admin\.list`: .*\*\*passes `search`\*\*, which is gone; \*\*used to return everything\*\*/)
    assert.match(report, /`all\(\(cursor\) => theList/)
    assert.match(report, /## 4\. One page, or all of them \(2 to decide\)/)
  })

  test('a list that used to return everything is decided once the call says how many, follows the pages, or is marked', async () => {
    const { result } = await run({ 'src/m.ts': [
      "import { variant, batch, lots, all, each } from '@proveanything/smartlinks'",
      'export const a = (c: string, p: string) => variant.list(c, p)',
      'export const b = (c: string, p: string) => variant.list(c, p, { limit: 20 })',
      'export const d = (c: string, p: string, cursor?: string) => batch.list(c, p, { cursor })',
      'export const e = (c: string, p: string) => all((cursor) => batch.list(c, p, { limit: 200, cursor }))',
      'export const f = (c: string, page: any) => all(() => lots.list(c, page))',
      '// sl-upgrade: ok the picker only ever shows the first few',
      'export const g = (c: string) => lots.list(c)',
      'export const h = (c: string, opts: any) => lots.list(c, opts)',
      'export const i = { queryFn: lots.list }',
      '',
    ].join('\n') }, { write: false })
    const { passesOf, leftToDo } = await load
    const pages = passesOf(result).find((p: any) => p.id === 'pages')
    assert.deepEqual(pages.left.map((w: any) => w.line), [2, 9, 10])
    assert.deepEqual(pages.decided.map((w: any) => [w.line, w.decided]), [
      [3, 'says how many'], [4, 'follows the pages'], [5, 'follows the pages'], [6, 'inside all() / each()'], [8, 'marked ok'],
    ])
    assert.equal(leftToDo(result, { only: 'pages' }), 3)
  })

  test('the passes: what is left in each, and nothing left once every place is dealt with', async () => {
    const before = await run({ 'src/n.ts': [
      "import { product, ai, variant, lots } from '@proveanything/smartlinks'",
      'export const one = (c: string, id: string) => product.get(c, id)',
      "export const gen = (c: string) => ai.generateContent(c, { contents: 'hi' })",
      'export const vs = (c: string, p: string) => variant.list(c, p)',
      "export const ls = (c: string) => lots.list(c, { search: 'oak' })",
      "export const bad = (e: any) => e.errorCode === 'lots.list.failed'",
      '',
    ].join('\n') }, { write: false })
    const { passesOf, leftToDo, formatReport } = await load
    const left = (r: any, write = false) => Object.fromEntries(passesOf(r, { write }).map((p: any) => [p.id, p.left.length]))
    assert.deepEqual(left(before.result), { automatic: 1, replace: 1, lists: 1, pages: 2, errors: 1, deletes: 0, untyped: 0 })
    assert.match(before.report, /\| 4 \| \*\*One page, or all of them\*\* \(`pages`\) \| 2 to decide \|/)
    // One pass on its own: only its places.
    const only = formatReport(before.result, { only: 'pages' }) as string
    assert.match(only, /## 4\. One page, or all of them \(2 to decide\)/)
    assert.doesNotMatch(only, /## 2\.|## The passes|What no script can see/)

    // The app after the move: every place dealt with.
    const after = await run({ 'src/n.ts': [
      "import { products, ai, variants, lots, all } from '@proveanything/smartlinks'",
      'export const one = (c: string, id: string) => products.get(id, { collectionId: c })',
      "export const gen = (c: string) => ai.chat.completions.admin.create({ collectionId: c, messages: [{ role: 'user', content: 'hi' }] })",
      'export const vs = (c: string, p: string) => all((cursor) => variants.admin.list({ collectionId: c, productId: p, limit: 200, cursor }))',
      "export const ls = (c: string) => lots.admin.list({ collectionId: c, q: 'oak', limit: 20 })",
      "export const bad = (e: any) => e.errorCode === 'LOTS_LIST_FAILED'",
      '',
    ].join('\n') }, { write: false })
    assert.deepEqual(left(after.result), { automatic: 0, replace: 0, lists: 0, pages: 0, errors: 0, deletes: 0, untyped: 0 })
    assert.equal(leftToDo(after.result), 0)
    assert.match(after.report, /\| 4 \| \*\*One page, or all of them\*\* \(`pages`\) \| 0 to decide, 2 decided \|/)
  })

  test('a delete is listed only where its answer is read, and a renamed delete is found under its new name', async () => {
    const { result, report } = await run({ 'src/d.ts': [
      "import { form, lots, userGroups, knowledge, template, segments } from '@proveanything/smartlinks'",
      'export const a = async (c: string, id: string) => { await form.remove(c, id) }',
      'export const b = async (c: string, id: string) => { const res = await lots.remove(c, id); return res.success }',
      'export const d = async (c: string, id: string) => { const group = await userGroups.remove(c, id); return group.name }',
      'export const e = (c: string, id: string) => knowledge.deleteSet(c, id).then((r) => r.deleted)',
      'export const f = (c: string, id: string) => template.remove(c, id)',
      'export const g = (c: string, id: string) => segments.remove(c, id).catch(() => null)',
      '// sl-upgrade: ok only checks that it came back',
      'export const h = async (c: string, id: string) => { const done = await lots.remove(c, id); return !!done }',
      'export const i = (c: string, g: string, u: string) => userGroups.removeMember(c, g, u)',
      '',
    ].join('\n') }, { write: true })
    const { passesOf } = await load
    const deletes = passesOf(result, { write: true }).find((p: any) => p.id === 'deletes')
    assert.deepEqual(deletes.all.map((w: any) => [w.line, w.name, w.read]), [
      [2, 'forms.admin.remove', false], [3, 'lots.admin.remove', true], [4, 'userGroups.admin.remove', true], [5, 'knowledge.admin.removeSet', true],
      [6, 'templates.admin.remove', false], [7, 'segments.admin.remove', false], [9, 'lots.admin.remove', true],
    ])
    assert.deepEqual(deletes.left.map((w: any) => w.line), [3, 4, 5])
    assert.match(read('src/d.ts'), /knowledge\.admin\.removeSet\(id, \{ collectionId: c \}\)/)
    assert.match(report, /\| 6 \| \*\*Deletes: one answer\*\* \(`deletes`\) \| 3 to change, of 7 deletes \|/)
    assert.match(report, /`src\/d\.ts:4` `userGroups\.admin\.remove`: was `UserGroup`, now `Deleted`\. It no longer answers the record/)
    assert.match(report, /`src\/d\.ts:5` `knowledge\.admin\.removeSet`: .*rejects with a 404/)
  })

  test('a list call hidden from the type-check by `any` is not finished until the `any` goes or a person notes it', async () => {
    const { result, report } = await run({ 'src/p.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'export const a = (c: string, p: string) => (SL as any).batch.list(c, p, { limit: 20 })',
      'const facets: any = SL.facets',
      'export const b = (c: string) => facets.publicList(c)',
      'export const d = async (c: string) => { const res: any = await SL.tags.list(c, { limit: 5 }); return res }',
      'export const e = (c: string) => SL.tags.list(c, { limit: 5 })',
      '// sl-upgrade: ok read as { items } two lines down',
      'export const f = async (c: string) => { const res: any = await SL.tags.list(c, { limit: 5 }); return res.items }',
      '',
    ].join('\n') }, { write: false })
    const { passesOf } = await load
    const lists = passesOf(result).find((p: any) => p.id === 'lists')
    assert.deepEqual(lists.all.map((w: any) => [w.line, w.name, w.untyped]), [
      [2, 'batches.admin.list', true], [4, 'facets.list', true], [5, 'tags.admin.list', true], [6, 'tags.admin.list', false], [8, 'tags.admin.list', false],
    ])
    assert.deepEqual(lists.left.map((w: any) => w.line), [2, 4, 5])
    assert.match(report, /3 the type-check can't see/)
    assert.match(report, /line 2 `batches\.admin\.list`: .*\*\*hidden from the type-check\*\* \(typed `any`\)/)
  })

  test('an app with a widget loader of its own is told what that means on SDK 3', async () => {
    const { result } = await run({
      'src/utils/widget-loader.ts': [
        "import * as SL from '@proveanything/smartlinks'",
        "const REQUIRE_MAP: Record<string, string> = { 'react': 'React', '@proveanything/smartlinks': 'SL' }",
        'export function ensureGlobals() { Object.assign(window, { SL }) }',
        'export const m = REQUIRE_MAP',
        '',
      ].join('\n'),
      'vite.config.widget.ts': "export default { build: { rollupOptions: { output: { globals: { '@proveanything/smartlinks': 'SL' } } } } }\n",
    }, { write: false })
    const { passesOf } = await load
    const left = passesOf(result).find((p: any) => p.id === 'errors').left
    const inLoader = left.filter((w: any) => w.file === 'src/utils/widget-loader.ts').map((w: any) => w.note)
    assert.equal(inLoader.length, 2)
    assert.ok(inLoader.some((n: string) => /a loader of its own/.test(n) && /EmbeddedWidget/.test(n) && /stay on SDK 2/.test(n)))
    assert.ok(inLoader.some((n: string) => /never put its own SDK there/.test(n)))
    // The same words in a build config are about this app's own build, not a loader.
    for (const w of left.filter((x: any) => x.file !== 'src/utils/widget-loader.ts')) assert.match(w.note, /In a build for SDK 3 it is `SL3`/)
  })

  test('finds SDK calls reached through a name taken from the SDK', async () => {
    const { work } = await run({ 'src/j.ts': "export function f(host: any, c: string) {\n  const { tags, product } = host.SL\n  const records = host.SL.app.records\n  return [tags.list(c), product.find(c, {}), records.list(c, 'a')]\n}\n" }, { write: false })
    assert.deepEqual(work.filter((w) => w.kind === 'list').map((w) => w.name).sort(), ['app.records.list', 'tags.admin.list'])
    assert.deepEqual(work.filter((w) => w.kind === 'removed').map((w) => w.name), ['product.find'])
  })

  test('old attestation writes are named as calls to leave alone', async () => {
    const { work, report } = await run({ 'src/k.ts': "import { attestation } from '@proveanything/smartlinks'\nexport const w = (c: string, p: string, id: string) => attestation.create(c, p, id, { public: {} } as any)\n" }, { write: false })
    assert.deepEqual(work.filter((w) => w.kind === 'hold').map((w) => [w.name, w.line]), [['attestation.create', 2]])
    assert.match(report, /## Leave these as they are/)
  })

  test('the manifest moves to the new shared-dependency contract; error codes that will not match are pointed out', async () => {
    const { work, result } = await run({
      'public/app.manifest.json': '{\n  "meta": { "name": "x", "sharedDependencies": "v7" }\n}\n',
      'src/l.ts': "export function h(e: any) {\n  if (e.errorCode === 'segments.list.failed') return 1\n  if (e.errorCode === 'NOT_FOUND') return 2\n  return e.details?.errorCode\n}\n",
    })
    assert.match(read('public/app.manifest.json'), /"sharedDependencies": "v9"/)
    assert.deepEqual(result.manifest, { file: 'public/app.manifest.json', from: 'v7', to: 'v9' })
    assert.deepEqual(work.filter((w) => w.kind === 'check').map((w) => w.line), [2, 4])
  })

  test('running it twice changes nothing the second time', async () => {
    const files = { 'src/m.ts': "import { product } from '@proveanything/smartlinks'\nexport const a = (c: string) => product.list(c)\n" }
    await run(files)
    const once = read('src/m.ts')
    const { upgradeApp } = await load
    const again = upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/m.ts'), once)
    assert.equal(again.files.length, 0)
  })

  test('the UI package must be its SDK 3 line: a 2.x one that still accepts SDK 3 is named, a 3.x one passes', async () => {
    const pkg = (version: string) => JSON.stringify({ name: '@proveanything/smartlinks-utils-ui', version, peerDependencies: { '@proveanything/smartlinks': '^2.0.0 || ^3.0.0-0' } })
    const old = await run({ 'src/p.ts': 'export {}\n', 'node_modules/@proveanything/smartlinks-utils-ui/package.json': pkg('2.0.14') }, { write: false })
    assert.deepEqual(old.result.packages.map((p: any) => [p.version, p.rangeOk, p.newEnough, p.ok]), [['2.0.14', true, false, false]])
    assert.match(old.report, /2\.0\.14 is older than 3\.0\.0-alpha\.0/)
    const fresh = await run({ 'src/p.ts': 'export {}\n', 'node_modules/@proveanything/smartlinks-utils-ui/package.json': pkg('3.0.0-alpha.0') }, { write: false })
    assert.deepEqual(fresh.result.packages.map((p: any) => p.ok), [true])
    assert.doesNotMatch(fresh.report, /Packages to update first/)
  })

  test('an argument that went is dropped only where it is a flag: an SDK 3 options object in its place stays', async () => {
    const src = "import { collections, authKit } from '@proveanything/smartlinks'\nexport const a = (o: any) => collections.admin.list(o)\nexport const b = (c: string, o: any) => authKit.admin.list({ ...o, collectionId: c })\nexport const d = () => collections.admin.list({ limit: 5 })\n"
    await run({ 'src/n.ts': src })
    assert.equal(read('src/n.ts'), src)
  })

  test('the admin flag: `true` is the function\'s twin in `.admin`, `false` goes, and a flag from elsewhere goes through `adminIf`', async () => {
    const { work } = await run({ 'src/o.ts': [
      "import { app, products, bookings, proof, asset } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, isAdmin: boolean, opts: any, SL: any) {',
      '  await app.records.list(c, a, { limit: 10 }, true)',
      '  await app.records.get(c, a, id, false)',
      '  await app.records.get(c, a, id)',
      '  await app.records.update(c, a, id, { x: 1 }, isAdmin)',
      '  await products.list(c, true, { limit: 5 })',
      '  await products.list(c, opts)',
      '  await products.list(c, isAdmin)',
      "  await bookings.get(c, a, id, true, { editToken: 't' })",
      "  await proof.get(c, 'p', id, true, ['data'])",
      '  await bookings.list(c, a, {}, true)',
      '  await app.records.remove(c, a, id, true)',
      '  await asset.listAdmin({ collectionId: c })',
      '  await asset.deleteAdmin({ collectionId: c, assetId: id })',
      '  await SL.app.cases.create(c, a, {}, true)',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/o.ts'), [
      "import { app, products, bookings, proofs, assets } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, isAdmin: boolean, opts: any, SL: any) {',
      '  await app.records.admin.list({ collectionId: c, appId: a, limit: 10 })',
      '  await app.records.get(id, { collectionId: c, appId: a })',
      '  await app.records.get(id, { collectionId: c, appId: a })',
      '  await app.records.adminIf(isAdmin).update(id, { collectionId: c, appId: a, x: 1 })',
      '  await products.admin.list({ collectionId: c, limit: 5 })',
      '  await products.list({ ...opts, collectionId: c })',
      '  await products.adminIf(isAdmin).list({ collectionId: c })',
      "  await bookings.admin.get(id, { collectionId: c, appId: a, editToken: 't' })",
      "  await proofs.admin.get(id, { collectionId: c, productId: 'p', include: ['data'] })",
      '  await bookings.admin.list({ collectionId: c, appId: a })',
      '  await app.records.admin.remove(id, { collectionId: c, appId: a })',
      '  await assets.admin.list({ collectionId: c })',
      '  await assets.admin.remove(id, { collectionId: c })',
      '  await SL.app.cases.admin.create({ collectionId: c, appId: a })',
      '}',
      '',
    ].join('\n'))
    const byHand = work.filter((w) => w.kind === 'by-hand').map((w) => [w.name, w.line, w.to])
    assert.deepEqual(byHand, [])
    // Run again: nothing moves twice, and what is left for a person is still listed.
    const once = read('src/o.ts')
    const { upgradeApp } = await load
    const again = upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/o.ts'), once)
    assert.equal(again.files.length, 0)
    assert.equal(again.work.filter((w: any) => w.kind === 'by-hand').length, 0)
  })

  test('the admin option: `admin: true` in an options object is the twin in `.admin`, a write only the business makes just loses it, and untyped options are left to a person', async () => {
    const { work } = await run({ 'src/ao.ts': [
      "import { appConfiguration, assets, app, functions } from '@proveanything/smartlinks'",
      "export async function f(c: string, a: string, file: any, opts: any, typed: { appId: string }) {",
      "  await appConfiguration.getConfig({ collectionId: c, appId: a, admin: true })",
      "  await appConfiguration.getConfig({ collectionId: c, appId: a, admin: false })",
      "  await appConfiguration.getConfig({ collectionId: c, appId: a })",
      "  await appConfiguration.setConfig({ collectionId: c, appId: a, admin: true, config: {} })",
      "  await appConfiguration.listData({ admin: true, collectionId: c, appId: a, limit: 5 })",
      "  await assets.upload({ file, scope: { type: 'collection', collectionId: c }, admin: true })",
      "  await app.options.get(c, a, 'type:machine', { admin: true, limit: 200 })",
      "  await functions.callAdmin(c, 'sync', {})",
      "  await appConfiguration.getConfig(opts)",
      "  await appConfiguration.getConfig(typed)",
      "}",
      "",
    ].join('\n') })
    assert.equal(read('src/ao.ts'), [
      "import { appConfiguration, assets, app, functions } from '@proveanything/smartlinks'",
      "export async function f(c: string, a: string, file: any, opts: any, typed: { appId: string }) {",
      "  await appConfiguration.admin.getConfig({ collectionId: c, appId: a })",
      "  await appConfiguration.getConfig({ collectionId: c, appId: a })",
      "  await appConfiguration.getConfig({ collectionId: c, appId: a })",
      "  await appConfiguration.admin.setConfig({ collectionId: c, appId: a, config: {} })",
      "  await appConfiguration.admin.listData({ collectionId: c, appId: a, limit: 5 })",
      '  await assets.admin.upload({ file, collectionId: c })',
      "  await app.options.admin.list({ collectionId: c, appId: a, source: 'type:machine', limit: 200 })",
      "  await functions.admin.call('sync', { collectionId: c, body: {} })",
      "  await appConfiguration.getConfig(opts)",
      "  await appConfiguration.getConfig(typed)",
      "}",
      "",
    ].join('\n'))
    // opts is `any`, so it might carry `admin`; `typed` can't.
    assert.deepEqual(work.filter((w) => w.kind === 'by-hand').map((w) => [w.name, w.line]), [['appConfiguration.getConfig', 11]])
    const once = read('src/ao.ts')
    const { upgradeApp } = await load
    const again = upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/ao.ts'), once)
    assert.equal(again.work.filter((w: any) => w.kind === 'by-hand').length, 1)
  })

  test('verbs: lookup, getSN, find, save and put become the rulebook\'s verbs, and secrets.set / put land on create / setValue without running into each other', async () => {
    await run({ 'src/v.ts': [
      "import { product, products, tags, secrets, authKit, app, nfc } from '@proveanything/smartlinks'",
      "export async function f(c: string, p: string, a: string) {",
      "  await product.lookupSN(c, p, 'SN-1')",
      "  await products.getSN(c, p, 0, 10)",
      "  await tags.lookupTags(c, { tagIds: ['T1'] })",
      "  await nfc.lookupTag('04A1')",
      "  await secrets.set(c, { name: 'k', value: 'v' })",
      "  await secrets.put(c, 'API_KEY', 'v')",
      "  await authKit.load(a)",
      "  await app.options.get(c, a, 'list:reasons')",
      "}",
      "",
    ].join('\n') })
    assert.equal(read('src/v.ts'), [
      "import { products, tags, secrets, authKit, app, nfc } from '@proveanything/smartlinks'",
      "export async function f(c: string, p: string, a: string) {",
      "  await products.admin.getBySerial('SN-1', { collectionId: c, productId: p })",
      "  await products.admin.listSerials({ collectionId: c, productId: p, startIndex: 0, count: 10 })",
      "  await tags.resolve({ collectionId: c, tagIds: ['T1'] })",
      "  await nfc.resolveTag({ tagId: '04A1' })",
      "  await secrets.admin.create({ collectionId: c, name: 'k', value: 'v' })",
      "  await secrets.admin.setValue('API_KEY', { collectionId: c, value: 'v' })",
      "  await authKit.get(a)",
      "  await app.options.list({ collectionId: c, appId: a, source: 'list:reasons' })",
      "}",
      "",
    ].join('\n'))
    const once = read('src/v.ts')
    const { upgradeApp } = await load
    upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/v.ts'), once)
  })

  test('arguments: the thing\'s own id first, then one named object; what the script can\'t move safely is left to a person', async () => {
    const { work } = await run({ 'src/r.ts': [
      "import { products, app } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, opts: any, args: any[], SL: any) {',
      '  await products.get(c, id)',
      "  await products.update(c, id, { name: 'x', description: 'y' })",
      '  await products.list(c, opts)',
      '  await products.list(c, { limit: 5 })',
      '  await products.list(c)',
      "  await app.records.create(c, a, { recordType: 'tip', data: { n: 1 } })",
      '  await app.records.update(c, a, id, opts)',
      '  await products.get(id, { collectionId: c })',
      '  await products.list({ collectionId: c, limit: 5 })',
      '  await products.get(...args)',
      "  await products.update(c, id, { collectionId: 'other' })",
      '  await products.get(c, products.get(c, id).then(() => id) as any)',
      "  await products.clone(c, id, { name: 'copy', sku: 'S-2', description: 'A copy of the product with a long description' })",
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/r.ts'), [
      "import { products, app } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, opts: any, args: any[], SL: any) {',
      '  await products.get(id, { collectionId: c })',
      "  await products.admin.update(id, { collectionId: c, name: 'x', description: 'y' })",
      '  await products.list({ ...opts, collectionId: c })',
      '  await products.list({ collectionId: c, limit: 5 })',
      '  await products.list({ collectionId: c })',
      "  await app.records.create({ collectionId: c, appId: a, recordType: 'tip', data: { n: 1 } })",
      '  await app.records.update(id, { ...opts, collectionId: c, appId: a })',
      '  await products.get(id, { collectionId: c })',
      '  await products.list({ collectionId: c, limit: 5 })',
      '  await products.get(...args)',
      "  await products.admin.update(c, id, { collectionId: 'other' })",
      '  await products.get(products.get(id, { collectionId: c }).then(() => id) as any, { collectionId: c })',
      '  await products.admin.clone(id, {',
      '    collectionId: c,',
      "    data: { name: 'copy', sku: 'S-2', description: 'A copy of the product with a long description' },",
      '  })',
      '}',
      '',
    ].join('\n'))
    const byHand = work.filter((w) => w.kind === 'by-hand').map((w) => [w.name, w.line])
    assert.deepEqual(byHand, [['products.get', 12], ['products.admin.update', 13]])
    assert.match(work.find((w) => w.line === 13).note, /already has \`collectionId\`/)
    // Run again: a call already in the new shape is never moved twice.
    const once = read('src/r.ts')
    const { upgradeApp } = await load
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    assert.equal(read('src/r.ts'), once)
  })

  test('arguments: a second options object is put flat beside the rest (bookings.move), and one not written out goes to a person', async () => {
    const { work } = await run({ 'src/m.ts': [
      "import { bookings } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, slot: string, opts: any) {',
      "  await bookings.move(c, a, id, { slotId: slot }, { editToken: 't' })",
      '  await bookings.move(c, a, id, { slotId: slot })',
      '  await bookings.move(c, a, id, { slotId: slot }, opts)',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/m.ts'), [
      "import { bookings } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, slot: string, opts: any) {',
      "  await bookings.move(id, { collectionId: c, appId: a, editToken: 't', slotId: slot })",
      '  await bookings.move(id, { collectionId: c, appId: a, slotId: slot })',
      '  await bookings.move(c, a, id, { slotId: slot }, opts)',
      '}',
      '',
    ].join('\n'))
    const hand = work.filter((w: any) => w.kind === 'by-hand' && w.name === 'bookings.move')
    assert.deepEqual(hand.map((w: any) => w.line), [5])
    assert.match(hand[0].note, /isn't written out as an object/)
  })

  test('arguments: a call that began with an object, a second object built elsewhere, and a listener', async () => {
    const { work } = await run({ 'src/d.ts': [
      "import { claimSets, realtime, functions, analytics, translations, dpp } from '@proveanything/smartlinks'",
      'export async function f(c: string, p: string, set: string, r: string, input: any, opts: any, reload: () => void) {',
      '  const scope = (partnerId: string) => ({ partnerId })',
      '  await claimSets.ranges.get({ collectionId: c }, set, r)',
      '  await claimSets.ranges.update(scope(p), set, r, input)',
      '  await claimSets.ranges.list({ collectionId: c }, set, { limit: 10 })',
      "  await claimSets.ranges.recordTag(scope(p), set, r, 'CODE', { uid: 'u' })",
      '  await claimSets.ranges.assign(scope(p), set, r, { collectionId: c })',
      "  realtime.onChange({ collectionId: c }, { type: 'cards' }, reload)",
      '  realtime.onChange({ collectionId: c }, {}, () => reload())',
      "  realtime.onStaffChange({ collectionId: c, appId: 'a' }, { type: 'stock' }, reload)",
      '  realtime.onMine({ collectionId: c }, reload)',
      "  realtime.channel({ collectionId: c, appId: 'a' }, 'draw')",
      "  await functions.call(c, 'quote', { size: 2 }, { appId: 'a' })",
      "  await functions.call(c, 'ping')",
      "  await functions.admin.call(c, 'sync', input, opts)",
      "  analytics.collection.track({ collectionId: c, eventType: 'page_view' }, { preferBeacon: false })",
      "  analytics.collection.track({ collectionId: c, eventType: 'page_view' })",
      "  await translations.resolve(c, { targetLanguage: 'fr', texts: ['a'] }, { useLocalCache: false })",
      "  await dpp.passports.update(c, 'pp1', { public: {} }, { replace: true })",
      "  await dpp.registry.get(c, 'acc')",
      "  await dpp.tasks.list(c, 'acc', { limit: 5 })",
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/d.ts'), [
      "import { claimSets, realtime, functions, analytics, translations, dpp } from '@proveanything/smartlinks'",
      'export async function f(c: string, p: string, set: string, r: string, input: any, opts: any, reload: () => void) {',
      '  const scope = (partnerId: string) => ({ partnerId })',
      '  await claimSets.ranges.admin.get(r, { claimSetId: set, collectionId: c })',
      '  await claimSets.ranges.admin.update(r, { ...scope(p), ...input, claimSetId: set })',
      '  await claimSets.ranges.admin.list({ claimSetId: set, limit: 10, collectionId: c })',
      "  await claimSets.ranges.admin.recordTag('CODE', { ...scope(p), claimSetId: set, rangeId: r, uid: 'u' })",
      '  await claimSets.ranges.admin.assign(scope(p), set, r, { collectionId: c })',
      "  realtime.onChange({ collectionId: c, where: { type: 'cards' } }, reload)",
      '  realtime.onChange({ collectionId: c }, () => reload())',
      "  realtime.onStaffChange({ collectionId: c, appId: 'a', where: { type: 'stock' } }, reload)",
      '  realtime.onMine({ collectionId: c }, reload)',
      "  realtime.channel('draw', { collectionId: c, appId: 'a' })",
      "  await functions.call('quote', { collectionId: c, body: { size: 2 }, appId: 'a' })",
      "  await functions.call('ping', { collectionId: c })",
      "  await functions.admin.call('sync', { ...opts, collectionId: c, body: input })",
      "  analytics.collection.track({ preferBeacon: false, collectionId: c, eventType: 'page_view' })",
      "  analytics.collection.track({ collectionId: c, eventType: 'page_view' })",
      "  await translations.resolve({ collectionId: c, useLocalCache: false, targetLanguage: 'fr', texts: ['a'] })",
      "  await dpp.passports.admin.update('pp1', { collectionId: c, replace: true, public: {} })",
      "  await dpp.registry.admin.get('acc', { collectionId: c })",
      "  await dpp.tasks.admin.list({ collectionId: c, env: 'acc', limit: 5 })",
      '}',
      '',
    ].join('\n'))
    // The one whose object changes meaning goes to a person.
    const hand = work.filter((w: any) => w.kind === 'by-hand')
    assert.deepEqual(hand.map((w: any) => [w.name, w.line]), [['claimSets.ranges.admin.assign', 8]])
    assert.match(hand[0].note, /toCollectionId/)
    // Run again: nothing moves twice.
    const once = read('src/d.ts')
    const { upgradeApp } = await load
    upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/d.ts'), once)
  })

  test('names the app sets up from the SDK in its own file are followed into the files that import them (relative and `@/` paths)', async () => {
    await run({
      'tsconfig.json': JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } } }),
      'src/lib/sl.ts': [
        "import * as SL from '@proveanything/smartlinks'",
        'export { SL }',
        'export const { memberships, collections } = SL',
        'export const records = SL.app.records',
        '',
      ].join('\n'),
      'src/a.tsx': [
        "import { memberships, records } from '@/lib/sl'",
        'export async function f(c: string, id: string, a: string) {',
        '  await memberships.admin.get(c, id)',
        "  await records.get(c, a, id)",
        '}',
        '',
      ].join('\n'),
      'src/views/b.ts': [
        "import { memberships as m } from '../lib/sl'",
        "export const g = (c: string) => m.plans(c, { limit: 5 })",
        '',
      ].join('\n'),
    })
    assert.equal(read('src/a.tsx'), [
      "import { memberships, records } from '@/lib/sl'",
      'export async function f(c: string, id: string, a: string) {',
      '  await memberships.admin.get(id, { collectionId: c })',
      '  await records.get(id, { collectionId: c, appId: a })',
      '}',
      '',
    ].join('\n'))
    assert.equal(read('src/views/b.ts'), "import { memberships as m } from '../lib/sl'\nexport const g = (c: string) => m.plans({ collectionId: c, limit: 5 })\n")
  })

  test('adminIf: a flag in options goes through the switch too, and `adminIf(true)` / `adminIf(false)` are written as the direct calls', async () => {
    const { work } = await run({ 'src/s.ts': [
      "import { appConfiguration, products } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, isAdmin: boolean, admin: boolean, ctx: any) {',
      '  await appConfiguration.getConfig({ collectionId: c, appId: a, admin: isAdmin })',
      '  await appConfiguration.getConfig({ collectionId: c, appId: a, admin })',
      '  await appConfiguration.getConfig({ collectionId: c, appId: a, admin: ctx.user.isAdmin })',
      '  await appConfiguration.getConfig({ collectionId: c, appId: a, admin: ctx.isAdmin() })',
      '  await products.adminIf(true).get(id, { collectionId: c })',
      '  await products.adminIf(false).get(id, { collectionId: c })',
      '  await products.adminIf(isAdmin).get(id, { collectionId: c })',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/s.ts'), [
      "import { appConfiguration, products } from '@proveanything/smartlinks'",
      'export async function f(c: string, a: string, id: string, isAdmin: boolean, admin: boolean, ctx: any) {',
      '  await appConfiguration.adminIf(isAdmin).getConfig({ collectionId: c, appId: a })',
      '  await appConfiguration.adminIf(admin).getConfig({ collectionId: c, appId: a })',
      '  await appConfiguration.adminIf(ctx.user.isAdmin).getConfig({ collectionId: c, appId: a })',
      '  await appConfiguration.getConfig({ collectionId: c, appId: a, admin: ctx.isAdmin() })',
      '  await products.admin.get(id, { collectionId: c })',
      '  await products.get(id, { collectionId: c })',
      '  await products.adminIf(isAdmin).get(id, { collectionId: c })',
      '}',
      '',
    ].join('\n'))
    assert.deepEqual(work.filter((w) => w.kind === 'by-hand').map((w) => w.line), [6])
    const once = read('src/s.ts')
    const { upgradeApp } = await load
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    assert.equal(read('src/s.ts'), once)
  })

  test('calls reached through \`any\` are listed, since the type-check can\'t see them; a marked one is not', async () => {
    const { result, report } = await run({ 'src/u.ts': [
      "import { products } from '@proveanything/smartlinks'",
      'export const a = (SL: any, c: string, id: string) => SL.products.get(id, { collectionId: c })',
      'export const b = (c: string, id: string) => (products as any).get(id, { collectionId: c })',
      'export const d = (c: string, id: string) => products.get(id, { collectionId: c })',
      '// sl-upgrade: ok checked by hand',
      'export const e = (SL: any, c: string, id: string) => SL.products.get(id, { collectionId: c })',
      '',
    ].join('\n') }, { write: false })
    assert.deepEqual(result.work.filter((w: any) => w.kind === 'untyped').map((w: any) => [w.line, w.name]), [[2, 'products.get'], [3, 'products.get']])
    assert.match(report, /## 7\. Calls the type-check can't see \(2 left\)/)
  })

  // `query` means one thing (docs/conventions.md). `products.query` was the product search and is the
  // standard query now: the one name that changed hands, so the script has to know what it has done.
  const QUERY_APP = [
    "import { products, order, interactions, facets, comms, claimSet } from '@proveanything/smartlinks'",
    'export async function f(c: string) {',
    "  await products.query(c, { query: { search: 'oak' } })",
    "  await products.query(c, { query: { search: 'oak' } }, true)",
    "  await products.standardQuery(c, { where: { status: 'active' }, count: true })",
    '  await products.standardQueryFields(c)',
    "  await order.query(c, { query: { status: 'paid' } })",
    "  await interactions.query(c, { interactionId: 'vote' })",
    "  await facets.query(c, { facetKeys: ['brand'] })",
    "  await facets.publicQuery(c, { facetKeys: ['brand'] })",
    "  await comms.queryByUser(c, { userId: 'u1' })",
    "  await claimSet.tagQuery(c, { productId: 'p1' })",
    '}',
    '',
  ].join('\n')
  const QUERY_APP_MOVED = [
    "import { products, orders, interactions, facets, comms, claimSets } from '@proveanything/smartlinks'",
    'export async function f(c: string) {',
    "  await products.search({ collectionId: c, filter: { search: 'oak' } })",
    "  await products.admin.search({ collectionId: c, filter: { search: 'oak' } })",
    "  await products.admin.query({ collectionId: c, where: { status: 'active' }, count: true })",
    '  await products.admin.queryFields({ collectionId: c })',
    "  await orders.admin.search({ collectionId: c, filter: { status: 'paid' } })",
    "  await interactions.admin.listEvents({ collectionId: c, interactionId: 'vote' })",
    "  await facets.admin.counts({ collectionId: c, facetKeys: ['brand'] })",
    "  await facets.counts({ collectionId: c, facetKeys: ['brand'] })",
    "  await comms.admin.listByUser({ collectionId: c, userId: 'u1' })",
    "  await claimSets.admin.getTagSummaryForProduct({ collectionId: c, productId: 'p1' })",
    '}',
    '',
  ].join('\n')

  test('query means one thing: an SDK 2 app has its search moved to `search` and its standard query to `query`, once', async () => {
    const { result } = await run({ 'src/q.ts': QUERY_APP })
    assert.equal(read('src/q.ts'), QUERY_APP_MOVED)
    // What it brought the app to is recorded, for the next run.
    const { ownVersion, upgradeApp, compareVersions, MARKER } = await load
    assert.equal(JSON.parse(read(MARKER)).sdk, result.marker)
    assert.ok(compareVersions(result.marker, ownVersion()) >= 0 && compareVersions(result.marker, '3.0.0-alpha.13') >= 0)
    // Run again: nothing moves twice (a second pass would take the public `facets.counts` for the admin one).
    const again = upgradeApp({ dir, major: '3', write: true })
    assert.equal(again.files.length, 0)
    assert.equal(read('src/q.ts'), QUERY_APP_MOVED)
    assert.ok(again.skipped > 0)
    // Even a standard query that passes only paging, which nothing else could tell from the old search.
    write('src/p.ts', "import { products } from '@proveanything/smartlinks'\nexport const page = (c: string) => products.admin.query({ collectionId: c, limit: 20 })\n")
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    assert.match(read('src/p.ts'), /products\.admin\.query\(\{ collectionId: c, limit: 20 \}\)/)
  })

  test('query means one thing: an app already on an SDK 3 alpha moves its alpha names, and an upgraded standard query is left alone', async () => {
    const alpha = [
      "import { products, orders, claimSets } from '@proveanything/smartlinks'",
      'export async function f(c: string, page: { limit: number }) {',
      "  await products.query({ collectionId: c, q: 'oak' })",
      '  await products.query({ collectionId: c, ...page })',
      "  await products.admin.query({ collectionId: c, q: 'oak' })",
      "  await products.standardQuery({ collectionId: c, where: { status: 'active' } })",
      "  await orders.query({ collectionId: c, q: 'paid' })",
      "  await claimSets.tagQuery({ collectionId: c, productId: 'p1' })",
      "  await products.adminIf(page.limit > 1).query({ collectionId: c, q: 'oak' })",
      '}',
      '',
    ].join('\n')
    const moved = [
      "import { products, orders, claimSets } from '@proveanything/smartlinks'",
      'export async function f(c: string, page: { limit: number }) {',
      "  await products.search({ collectionId: c, q: 'oak' })",
      '  await products.search({ collectionId: c, ...page })',
      "  await products.admin.search({ collectionId: c, q: 'oak' })",
      "  await products.admin.query({ collectionId: c, where: { status: 'active' } })",
      "  await orders.admin.search({ collectionId: c, q: 'paid' })",
      "  await claimSets.admin.getTagSummaryForProduct({ collectionId: c, productId: 'p1' })",
      "  await products.adminIf(page.limit > 1).search({ collectionId: c, q: 'oak' })",
      '}',
      '',
    ].join('\n')
    const { upgradeApp, MARKER } = await load
    // Its code is at alpha.12 (said with --from, or by the file a run at alpha.12 would have left).
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/q.ts', alpha)
    write(MARKER, JSON.stringify({ sdk: '3.0.0-alpha.12' }))
    upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/q.ts'), moved)
    // The same with --from and no file.
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/q.ts', alpha)
    upgradeApp({ dir, major: '3', write: true, from: '3.0.0-alpha.12' })
    assert.equal(read('src/q.ts'), moved)
    // Its code is already at alpha.13: nothing is renamed, the paging-only standard query included.
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/q.ts', moved)
    write(MARKER, JSON.stringify({ sdk: '3.0.0-alpha.13' }))
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    assert.equal(read('src/q.ts'), moved)
  })

  test('query means one thing: with no record of an earlier run, a call that passes the standard query\'s own words keeps its name', async () => {
    // No .smartlinks-upgrade.json (deleted, or the app was moved by hand). `where`, `select`, `count`,
    // `groupBy` and `aggregates` are only the standard query's, so these calls are the new owner already.
    const src = [
      "import { products } from '@proveanything/smartlinks'",
      'export async function f(c: string) {',
      "  await products.query({ collectionId: c, where: { status: 'active' }, limit: 20 })",
      "  await products.query({ collectionId: c, groupBy: ['status'], aggregates: { n: { count: true } } })",
      "  await products.admin.query({ collectionId: c, where: { status: 'active' } })",
      "  await products.query({ collectionId: c, q: 'oak' })",
      '}',
      '',
    ].join('\n')
    await run({ 'src/q.ts': src })
    // The standard query is the business's, so it is in `.admin`; one written there already stays.
    assert.equal(read('src/q.ts'), src.replace("products.query({ collectionId: c, q: 'oak' })", "products.search({ collectionId: c, q: 'oak' })")
      .replace("products.query({ collectionId: c, where", "products.admin.query({ collectionId: c, where").replace("products.query({ collectionId: c, groupBy", "products.admin.query({ collectionId: c, groupBy"))
  })

  // .admin means "needs an admin sign-in", everywhere (docs/conventions.md). A call only the business can make
  // moved under its group's `.admin`; a `public…` name became the plain one, and the admin call that had the
  // plain name moved to `.admin`. Those last ones are swaps: moved twice, a public call would become an admin one.
  const ADMIN_APP = [
    "import * as SL from '@proveanything/smartlinks'",
    "import { product, attestations, facets, ai, broadcasts } from '@proveanything/smartlinks'",
    'export async function f(c: string, id: string) {',
    "  await product.update(c, id, { name: 'x' })",
    "  await attestations.list(c, { subjectType: 'proof', subjectId: id })",
    "  await attestations.publicList(c, { subjectType: 'proof', subjectId: id })",
    '  await facets.list(c)',
    '  await facets.publicList(c)',
    "  await SL.app.records.remove(c, 'app', id, true)",
    "  await broadcasts.send(c, id, { pageSize: 100 })",
    '  const fn = facets.publicGet',
    '  return fn',
    '}',
    '',
  ].join('\n')
  const ADMIN_APP_MOVED = [
    "import * as SL from '@proveanything/smartlinks'",
    "import { products, attestations, facets, ai, broadcasts } from '@proveanything/smartlinks'",
    'export async function f(c: string, id: string) {',
    "  await products.admin.update(id, { collectionId: c, name: 'x' })",
    "  await attestations.admin.list({ collectionId: c, subjectType: 'proof', subjectId: id })",
    "  await attestations.list({ collectionId: c, subjectType: 'proof', subjectId: id })",
    '  await facets.admin.list({ collectionId: c })',
    '  await facets.list({ collectionId: c })',
    "  await SL.app.records.admin.remove(id, { collectionId: c, appId: 'app' })",
    "  await broadcasts.admin.send(id, { collectionId: c, pageSize: 100 })",
    '  const fn = facets.get',
    '  return fn',
    '}',
    '',
  ].join('\n')

  test('.admin everywhere: an SDK 2 app has its admin calls moved under .admin and its public… calls made plain, once', async () => {
    const { result } = await run({ 'src/a.ts': ADMIN_APP })
    assert.equal(read('src/a.ts'), ADMIN_APP_MOVED)
    const { upgradeApp, compareVersions, MARKER } = await load
    assert.ok(compareVersions(JSON.parse(read(MARKER)).sdk, '3.0.0-alpha.16') >= 0)
    assert.equal(JSON.parse(read(MARKER)).sdk, result.marker)
    // Run again: the plain names are the public calls now, and must NOT move to .admin.
    const again = upgradeApp({ dir, major: '3', write: true })
    assert.equal(again.files.length, 0)
    assert.equal(read('src/a.ts'), ADMIN_APP_MOVED)
  })

  test('.admin everywhere: an app on an SDK 3 alpha moves by name alone, through the names it reaches the SDK by', async () => {
    const alpha = [
      "import * as SL from '@proveanything/smartlinks'",
      "import { facets, files, ai, assets, products, orders, functions } from '@proveanything/smartlinks'",
      'const records = SL.app.records',
      'export async function f(c: string, id: string, isAdmin: boolean) {',
      '  await facets.list({ collectionId: c })',
      '  await facets.publicList({ collectionId: c })',
      "  await files.keep('f1', { collectionId: c, private: true })",
      "  await records.remove(id, { collectionId: c, appId: 'app' })",
      "  await records.get(id, { collectionId: c, appId: 'app' })",
      "  await SL.dpp.passports.update('pp1', { collectionId: c, replace: true })",
      "  await ai.public.sessions.create({ collectionId: c })",
      "  await ai.sessions.list({ collectionId: c })",
      "  await ai.public.agentRun({ collectionId: c, message: 'hi' })",
      "  await assets.remove('a1', { scope: { type: 'collection', collectionId: c } })",
      "  await products.query({ collectionId: c, limit: 20 })",
      "  await orders.items.query({ collectionId: c, where: { status: 'paid' } })",
      "  await products.adminIf(isAdmin).get(id, { collectionId: c })",
      "  await functions.call('sync', { collectionId: c, body: {} })",
      '}',
      '',
    ].join('\n')
    const moved = [
      "import * as SL from '@proveanything/smartlinks'",
      "import { facets, files, ai, assets, products, orders, functions } from '@proveanything/smartlinks'",
      'const records = SL.app.records',
      'export async function f(c: string, id: string, isAdmin: boolean) {',
      '  await facets.admin.list({ collectionId: c })',
      '  await facets.list({ collectionId: c })',
      "  await files.admin.keep('f1', { collectionId: c, private: true })",
      "  await records.admin.remove(id, { collectionId: c, appId: 'app' })",
      "  await records.get(id, { collectionId: c, appId: 'app' })",
      "  await SL.dpp.passports.admin.update('pp1', { collectionId: c, replace: true })",
      "  await ai.sessions.create({ collectionId: c })",
      "  await ai.sessions.admin.list({ collectionId: c })",
      "  await ai.agent.run({ collectionId: c, message: 'hi' })",
      "  await assets.admin.removeScoped('a1', { scope: { type: 'collection', collectionId: c } })",
      "  await products.admin.query({ collectionId: c, limit: 20 })",
      "  await orders.items.admin.query({ collectionId: c, where: { status: 'paid' } })",
      "  await products.adminIf(isAdmin).get(id, { collectionId: c })",
      "  await functions.call('sync', { collectionId: c, body: {} })",
      '}',
      '',
    ].join('\n')
    const { upgradeApp, MARKER } = await load
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/a.ts', alpha)
    write(MARKER, JSON.stringify({ sdk: '3.0.0-alpha.15' }))
    const first = upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/a.ts'), moved)
    assert.deepEqual(first.work.filter((w: any) => w.kind === 'by-hand').map((w: any) => w.name), [])
    assert.equal(JSON.parse(read(MARKER)).sdk, first.marker)
    // Run again: nothing moves twice.
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    assert.equal(read('src/a.ts'), moved)
  })

  test('ai: ids in a row become one object, from SDK 2 and from an SDK 3 alpha, once', async () => {
    const { upgradeApp, MARKER } = await load
    const sdk2 = [
      "import { ai } from '@proveanything/smartlinks'",
      "export async function f(c: string, id: string, body: any) {",
      "  await ai.sessions.create(c, { appId: 'a1' })",
      "  await ai.public.sessions.get(c, id)",
      "  await ai.sessions.append(c, id, [], { usage: {} })",
      "  await ai.chat.responses.create(c, body)",
      "  await ai.tools.run(c, 'pdf.extract', { url: 'u' })",
      "  await ai.public.getRateLimit(c, 'u1')",
      "}",
      "",
    ].join('\n')
    const alpha = [
      "import { ai } from '@proveanything/smartlinks'",
      "export async function f(c: string, id: string, body: any) {",
      "  await ai.sessions.admin.create(c, { appId: 'a1' })",
      "  await ai.sessions.get(c, id)",
      "  await ai.sessions.admin.append(c, id, [], { usage: {} })",
      "  await ai.chat.responses.admin.create(c, body)",
      "  await ai.tools.admin.run(c, 'pdf.extract', { url: 'u' })",
      "  await ai.rateLimit.get(c, 'u1')",
      "}",
      "",
    ].join('\n')
    const moved = [
      "import { ai } from '@proveanything/smartlinks'",
      "export async function f(c: string, id: string, body: any) {",
      "  await ai.sessions.admin.create({ collectionId: c, appId: 'a1' })",
      "  await ai.sessions.get(id, { collectionId: c })",
      "  await ai.sessions.admin.append(id, { collectionId: c, items: [], usage: {} })",
      "  await ai.chat.responses.admin.create({ ...body, collectionId: c })",
      "  await ai.tools.admin.run('pdf.extract', { collectionId: c, args: { url: 'u' } })",
      "  await ai.rateLimit.get({ collectionId: c, userId: 'u1' })",
      "}",
      "",
    ].join('\n')
    // An SDK 2 app: the name moves and the arguments with it.
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/a.ts', sdk2)
    upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/a.ts'), moved)
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    // An app already on 3.0.0-alpha.16 names: only the arguments move.
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/a.ts', alpha)
    write(MARKER, JSON.stringify({ sdk: '3.0.0-alpha.16' }))
    upgradeApp({ dir, major: '3', write: true })
    assert.equal(read('src/a.ts'), moved)
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
  })

  test('.admin everywhere: the SDK loaded by the app itself (a dynamic import, a helper that hands it back) is followed', async () => {
    const { upgradeApp, MARKER } = await load
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/sl.ts', "export const getSL = () => import('@proveanything/smartlinks')\n")
    const src = [
      "import { getSL } from './sl'",
      "let SDK: typeof import('@proveanything/smartlinks') | null = null",
      'const mine = async () => { if (!SDK) SDK = await import(\'@proveanything/smartlinks\'); return SDK }',
      'export async function save(c: string, other: { appConfiguration: { setConfig(p: any): void } }) {',
      '  const sl = await getSL()',
      "  await sl.appConfiguration.setConfig({ collectionId: c, appId: 'fonts', config: {} })",
      '  const two = await mine()',
      "  await two.products.update('p1', { collectionId: c, name: 'x' })",
      "  await (await import('@proveanything/smartlinks')).facets.publicList({ collectionId: c })",
      '  other.appConfiguration.setConfig({ collectionId: c })',
      '}',
      '',
    ].join('\n')
    write('src/h.ts', src)
    write(MARKER, JSON.stringify({ sdk: '3.0.0-alpha.15' }))
    upgradeApp({ dir, major: '3', write: true })
    // Only the calls on the SDK move: `other` is the app's own object with the same names.
    assert.equal(read('src/h.ts'), src.replace('sl.appConfiguration.setConfig', 'sl.appConfiguration.admin.setConfig')
      .replace('two.products.update', 'two.products.admin.update').replace('.facets.publicList', '.facets.list'))
  })

  test('.admin everywhere: the table never sends one name two ways, and every swap is dated', async () => {
    const { loadTable } = await load
    const table = loadTable('3')
    const renames = table.changes.filter((c: any) => c.kind === 'renamed' && c.mechanical && !c.what)
    const by = new Map<string, any[]>()
    for (const c of renames) by.set(c.name, [...(by.get(c.name) || []), c])
    // Two renames from one name are told apart by `unless` (the words only the newer owner takes).
    const twice = [...by].filter(([, list]) => list.length > 1)
    assert.deepEqual(twice.map(([name]) => name).sort(), ['orders.query', 'products.query'])
    for (const [, list] of twice) assert.ok(list.some((c) => c.unless), 'one of the two says what the newer owner passes')
    // A swap: a name that one call left and another took. Each side is dated, so a run after the move skips both.
    const targets = new Set(renames.map((c: any) => c.to))
    const swaps = renames.filter((c: any) => c.since === '3.0.0-alpha.16' && targets.has(c.name))
    assert.ok(swaps.length >= 30, `${swaps.length} swaps`)
    for (const c of renames.filter((x: any) => targets.has(x.name) && by.get(x.name)!.length === 1)) assert.ok(c.since, `${c.name} is taken by another call, so its own move must be dated`)
  })

  test('versions are compared as versions: alpha.9 is before alpha.13, and a release is after its alphas', async () => {
    const { compareVersions } = await load
    assert.equal(compareVersions('3.0.0-alpha.9', '3.0.0-alpha.13'), -1)
    assert.equal(compareVersions('3.0.0-alpha.13', '3.0.0-alpha.13'), 0)
    assert.equal(compareVersions('3.0.0', '3.0.0-alpha.13'), 1)
    assert.equal(compareVersions('2.2.43', '3.0.0-alpha.1'), -1)
    assert.equal(compareVersions('3.1.0', '3.0.9'), 1)
  })
})

describe('smartlinks-upgrade: a call whose one object changed', () => {
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-upgrade-obj-')) })
  after(() => { fs.rmSync(dir, { recursive: true, force: true }) })

  test('search: `query` becomes `filter`, from SDK 2 and from an SDK 3 alpha, once', async () => {
    const { upgradeApp } = await load
    await run({ 'src/a.ts': [
      "import { products, order } from '@proveanything/smartlinks'",
      'export async function f(c: string) {',
      "  await products.query(c, { query: { status: ['active'] }, limit: 5 })",
      "  await order.query(c, { query: { status: 'paid' } })",
      '}',
      '',
    ].join('\n') })
    const want = [
      "import { products, orders } from '@proveanything/smartlinks'",
      'export async function f(c: string) {',
      "  await products.search({ collectionId: c, filter: { status: ['active'] }, limit: 5 })",
      "  await orders.admin.search({ collectionId: c, filter: { status: 'paid' } })",
      '}',
      '',
    ].join('\n')
    assert.equal(read('src/a.ts'), want)
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    assert.equal(read('src/a.ts'), want)

    // An app already on an SDK 3 alpha: only the key moves.
    fs.rmSync(dir, { recursive: true, force: true })
    write('src/a.ts', [
      "import { products, facets } from '@proveanything/smartlinks'",
      'export async function f(c: string, query: { status: string[] }) {',
      "  await products.search({ collectionId: c, q: 'gin', query })",
      "  await facets.counts({ collectionId: c, facetKeys: ['brand'], query: { facetEquals: { brand: 'acme' } } })",
      "  await products.admin.query({ collectionId: c, where: { status: 'active' } })",
      '}',
      '',
    ].join('\n'))
    const alpha = [
      "import { products, facets } from '@proveanything/smartlinks'",
      'export async function f(c: string, query: { status: string[] }) {',
      "  await products.search({ collectionId: c, q: 'gin', filter: query })",
      "  await facets.counts({ collectionId: c, facetKeys: ['brand'], filter: { facetEquals: { brand: 'acme' } } })",
      "  await products.admin.query({ collectionId: c, where: { status: 'active' } })",
      '}',
      '',
    ].join('\n')
    upgradeApp({ dir, major: '3', write: true, from: '3.0.0-alpha.17' })
    assert.equal(read('src/a.ts'), alpha)
    assert.equal(upgradeApp({ dir, major: '3', write: true }).files.length, 0)
    assert.equal(read('src/a.ts'), alpha)
  })

  test('search: filters built elsewhere go to a person, and ones that hold no `query` are left alone', async () => {
    const { work } = await run({ 'src/b.ts': [
      "import { products } from '@proveanything/smartlinks'",
      'export async function f(c: string, loose: any) {',
      "  const old = { q: 'gin', query: { status: ['active'] } }",
      "  const fine = { q: 'gin', limit: 5 }",
      '  await products.search({ collectionId: c, ...old })',
      '  await products.search({ collectionId: c, ...fine })',
      '  await products.search(loose)',
      '}',
      '',
    ].join('\n') })
    const mine = work.filter((w) => w.kind === 'by-hand' && w.name === 'products.search')
    assert.deepEqual(mine.map((w) => w.line), [5, 7])
    assert.match(mine[0].note, /holds `query`/)
    assert.match(mine[1].note, /can't see whether it holds `query`/)
  })

  test('assets: the id comes first and the scope is written flat, once', async () => {
    const { upgradeApp } = await load
    await run({ 'src/c.ts': [
      "import { asset, assets } from '@proveanything/smartlinks'",
      "type Scope = { type: 'collection'; collectionId: string } | { type: 'product'; collectionId: string; productId: string }",
      'export async function f(collectionId: string, productId: string, assetId: string, file: File, scope: Scope, patch: { name?: string }) {',
      "  await asset.upload({ file, scope: { type: 'product', collectionId, productId }, name: 'a.png', admin: true })",
      '  await assets.admin.upload({ file, scope })',
      "  await assets.list({ scope: { type: 'collection', collectionId }, limit: 20 })",
      '  await assets.admin.update({ collectionId, assetId, ...patch })',
      '  await assets.admin.remove({ collectionId, assetId: assetId })',
      '  await assets.admin.removeScoped({ assetId, scope })',
      '  await assets.admin.replaceFile({ collectionId, assetId, file })',
      '  await assets.admin.update(assetId, { collectionId, name: "x" })',
      '}',
      '',
    ].join('\n') })
    const want = [
      "import { assets } from '@proveanything/smartlinks'",
      "type Scope = { type: 'collection'; collectionId: string } | { type: 'product'; collectionId: string; productId: string }",
      'export async function f(collectionId: string, productId: string, assetId: string, file: File, scope: Scope, patch: { name?: string }) {',
      "  await assets.admin.upload({ file, collectionId, productId, name: 'a.png' })",
      '  await assets.admin.upload({ ...scope, file })',
      '  await assets.list({ collectionId, limit: 20 })',
      '  await assets.admin.update(assetId, { collectionId, ...patch })',
      '  await assets.admin.remove(assetId, { collectionId })',
      '  await assets.admin.removeScoped(assetId, { ...scope })',
      '  await assets.admin.replaceFile(assetId, { collectionId, file })',
      '  await assets.admin.update(assetId, { collectionId, name: "x" })',
      '}',
      '',
    ].join('\n')
    assert.equal(read('src/c.ts'), want)
    const again = upgradeApp({ dir, major: '3', write: true })
    assert.equal(again.files.length, 0)
    assert.equal(read('src/c.ts'), want)
  })

  test('assets: an object built elsewhere, or an id spread in, goes to a person', async () => {
    const { work } = await run({ 'src/d.ts': [
      "import { assets } from '@proveanything/smartlinks'",
      'export async function f(collectionId: string, file: File, opts: { assetId: string; collectionId: string }) {',
      "  const up = { file, scope: { type: 'collection' as const, collectionId } }",
      '  await assets.upload(up)',
      '  await assets.admin.update({ ...opts, name: "x" })',
      '  await assets.upload({ collectionId, file })',
      '}',
      '',
    ].join('\n') })
    const mine = work.filter((w) => w.kind === 'by-hand')
    assert.deepEqual(mine.map((w) => [w.name, w.line]), [['assets.upload', 4], ['assets.admin.update', 5]])
  })
})

// The type-led step (scripts/lib/upgrade-types.mjs): with the first step's changes in place, the app is
// type-checked against this SDK, and old-shaped code reading a new-shaped answer is mended. The rule under
// test: it acts only where the compiler reports the old shape on one of the SDK's own types, so right code
// is never touched and a second run changes nothing.
describe('smartlinks-upgrade: the type-led step', () => {
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-upgrade-typed-')) })
  after(() => { fs.rmSync(dir, { recursive: true, force: true }) })

  // The app sees this SDK's own source as `@proveanything/smartlinks`, as an app with SDK 3 installed would.
  const sdk = path.resolve(__dirname, '../src/index.ts').replace(/\\/g, '/')
  const tsconfig = (paths: Record<string, string[]> = { '@proveanything/smartlinks': [sdk] }) => JSON.stringify({
    compilerOptions: { target: 'ES2020', module: 'ESNext', moduleResolution: 'node', strict: true, noEmit: true, skipLibCheck: true, lib: ['ES2020', 'DOM'], baseUrl: '.', paths },
    include: ['src'],
  })

  test('a list read the old way is read from `.items`', async () => {
    const { result } = await run({ 'tsconfig.json': tsconfig(), 'src/lists.ts': [
      "import { app, template, proof } from '@proveanything/smartlinks'",
      'type Row = { id: string }',
      'export async function pages(c: string, appId: string) {',
      "  const page = await app.records.list(c, appId, { recordType: 'pledge', limit: 100 }, true)",
      '  const rows: Row[] = (page?.data ?? []).map((r) => ({ id: r.id }))',
      '  const { data } = await app.records.list(c, appId, { limit: 5 }, true)',
      '  const [a, b] = await Promise.all([app.records.list(c, appId, { limit: 5 }, true), app.records.list(c, appId, { limit: 6 }, true)])',
      '  return [...rows, ...data.map((r) => ({ id: r.id })), ...(a?.data ?? []), ...b.data]',
      '}',
      'export async function wanted(c: string) {',
      '  const all = await template.getAll(c)',
      '  return (all || []).filter((t) => !!t.id)',
      '}',
      'export async function counted(c: string, p: string) {',
      '  const proofs = await proof.getByProduct(c, p)',
      '  const byId = new Map(proofs.map((x) => [x.id, x]))',
      '  return { n: proofs.length, first: proofs[0], byId }',
      '}',
      'export async function typed(c: string): Promise<{ id: string }[]> {',
      '  return await template.getAll(c)',
      '}',
      'export function handedOn(c: string): Promise<{ id: string }[]> {',
      '  return template.getAll(c)',
      '}',
      'export async function looped(c: string) {',
      '  const out: string[] = []',
      '  for (const t of await template.getAll(c)) out.push(t.id)',
      '  return out',
      '}',
      '',
    ].join('\n') })
    const want = [
      "import { app, templates, proofs as proofsApi } from '@proveanything/smartlinks'",
      'type Row = { id: string }',
      'export async function pages(c: string, appId: string) {',
      "  const page = await app.records.admin.list({ collectionId: c, appId, recordType: 'pledge', limit: 100 })",
      '  const rows: Row[] = (page?.items ?? []).map((r) => ({ id: r.id }))',
      '  const { items: data } = await app.records.admin.list({ collectionId: c, appId, limit: 5 })',
      '  const [a, b] = await Promise.all([app.records.admin.list({ collectionId: c, appId, limit: 5 }), app.records.admin.list({ collectionId: c, appId, limit: 6 })])',
      '  return [...rows, ...data.map((r) => ({ id: r.id })), ...(a?.items ?? []), ...b.items]',
      '}',
      'export async function wanted(c: string) {',
      // A name only ever used as the array it was reads `.items` once, where it is set: `proofs[0]`, which the
      // type-check would let through, is right as well.
      '  const all = (await templates.admin.list({ collectionId: c })).items',
      '  return (all || []).filter((t) => !!t.id)',
      '}',
      'export async function counted(c: string, p: string) {',
      '  const proofs = (await proofsApi.admin.listByProduct({ collectionId: c, productId: p })).items',
      '  const byId = new Map(proofs.map((x) => [x.id, x]))',
      '  return { n: proofs.length, first: proofs[0], byId }',
      '}',
      'export async function typed(c: string): Promise<{ id: string }[]> {',
      '  return (await templates.admin.list({ collectionId: c })).items',
      '}',
      'export function handedOn(c: string): Promise<{ id: string }[]> {',
      '  return templates.admin.list({ collectionId: c }).then((r) => r.items)',
      '}',
      'export async function looped(c: string) {',
      '  const out: string[] = []',
      '  for (const t of (await templates.admin.list({ collectionId: c })).items) out.push(t.id)',
      '  return out',
      '}',
      '',
    ].join('\n')
    assert.equal(read('src/lists.ts'), want)
    assert.equal(result.typed.ran, true)
    assert.equal(result.typed.errorsLeft, 0)

    // Run again: nothing to do, and nothing changes.
    const { upgradeApp } = await load
    const again = upgradeApp({ dir, major: '3', write: true })
    assert.equal(again.files.length, 0)
    assert.equal(again.typed.fixes.length, 0)
    assert.equal(read('src/lists.ts'), want)
  })

  test('a name read both ways is mended where it is used as an array', async () => {
    await run({ 'tsconfig.json': tsconfig(), 'src/both.ts': [
      "import { template } from '@proveanything/smartlinks'",
      'export async function page(c: string) {',
      '  const res = await template.getAll(c)',
      '  return { ids: res.map((t) => t.id), more: res.nextCursor !== null }',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/both.ts'), [
      "import { templates } from '@proveanything/smartlinks'",
      'export async function page(c: string) {',
      '  const res = await templates.admin.list({ collectionId: c })',
      '  return { ids: res.items.map((t) => t.id), more: res.nextCursor !== null }',
      '}',
      '',
    ].join('\n'))
  })

  test('a field that only changed name is read by its new one; one that still exists is left', async () => {
    const { result } = await run({ 'tsconfig.json': tsconfig(), 'src/contact.ts': [
      "import { contact } from '@proveanything/smartlinks'",
      "import type { ContactResponse } from '@proveanything/smartlinks'",
      'export async function mine(collectionId: string): Promise<string | null> {',
      '  const res = await contact.publicGetMine(collectionId)',
      '  const existing = res?.contact',
      '  if (existing?.contactId) return existing.contactId',
      '  return null',
      '}',
      'export const idOf = (c: ContactResponse) => c.contactId',
      'export async function make(collectionId: string, email: string) {',
      '  const { contactId } = await contact.publicUpsert(collectionId, { email })',
      '  return contactId',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/contact.ts'), [
      "import { contacts } from '@proveanything/smartlinks'",
      "import type { Contact } from '@proveanything/smartlinks'",
      'export async function mine(collectionId: string): Promise<string | null> {',
      '  const res = await contacts.getMine({ collectionId })',
      '  const existing = res?.contact',
      '  if (existing?.id) return existing.id',
      '  return null',
      '}',
      'export const idOf = (c: Contact) => c.id',
      'export async function make(collectionId: string, email: string) {',
      // The contact step still answers `contactId`: no error, so no change.
      '  const { contactId } = await contacts.upsert({ collectionId, email })',
      '  return contactId',
      '}',
      '',
    ].join('\n'))
    assert.deepEqual(result.typed.fixes.map((f: any) => [f.line, f.what]), [[6, '`.contactId` is `.id`'], [6, '`.contactId` is `.id`'], [9, '`.contactId` is `.id`']])
  })

  test('code already written for SDK 3 is left alone', async () => {
    const src = [
      "import { templates, contacts } from '@proveanything/smartlinks'",
      'export async function page(collectionId: string) {',
      '  const res = await templates.admin.list({ collectionId })',
      '  const mine = await contacts.getMine({ collectionId })',
      '  return { ids: res.items.map((t) => t.id), more: res.nextCursor, me: mine.contact?.id, res }',
      '}',
      '',
    ].join('\n')
    const { result } = await run({ 'tsconfig.json': tsconfig(), 'src/new.ts': src })
    assert.equal(read('src/new.ts'), src)
    assert.equal(result.files.length, 0)
    assert.deepEqual(result.typed.fixes, [])
    assert.equal(result.typed.errorsLeft, 0)
  })

  test('an option a list does not take, spread in or built earlier, is reported: the type-check lets it by and the API refuses it', async () => {
    const { work, result } = await run({ '.smartlinks-upgrade.json': JSON.stringify({ sdk: '3.0.0-alpha.41' }), 'tsconfig.json': tsconfig(), 'src/opts.ts': [
      "import { interactions, products } from '@proveanything/smartlinks'",
      'export async function mine(collectionId: string, appId: string, productId: string, rows: string[], extra: Record<string, unknown>) {',
      '  const options: { appId?: string; productId?: string } = { appId, productId }',
      '  await interactions.list({ ...options, collectionId, limit: 200 })',
      '  await interactions.myInteractions({ collectionId, body: { ...options, limit: 200 } })',
      '  const whole = { collectionId, appId, proofId: productId }',
      '  await interactions.list(whole)',
      '  // sl-upgrade: ok checked by hand',
      '  await interactions.list(whole)',
      // Nothing wrong with these: known options, a bag that can hold anything, and an array.
      '  await interactions.list({ ...(appId ? { appId } : {}), collectionId })',
      '  await interactions.list({ ...extra, collectionId })',
      '  await products.list({ collectionId, expand: [\'facets\'] })',
      '  return rows',
      '}',
      '',
    ].join('\n') }, { write: false })
    assert.deepEqual(result.typed.left, [])
    assert.deepEqual(work.filter((w: any) => w.kind === 'option').map((w: any) => [w.line, w.name, w.option]), [
      [4, 'interactions.list', 'productId'], [5, 'interactions.myInteractions', 'productId'], [7, 'interactions.list', 'proofId'],
    ])
  })

  test('an error that is not about the SDK is nobody\'s to mend here', async () => {
    const src = [
      'type Page = { data: string[] }',
      'export const first = (p: Page, q: { items: number[]; nextCursor: null }) => [p.rows, q.data, q.map(String)]',
      '',
    ].join('\n')
    const { result } = await run({ 'tsconfig.json': tsconfig(), 'src/own.ts': src, 'src/sdk.ts': "export { templates } from '@proveanything/smartlinks'\n" })
    assert.equal(read('src/own.ts'), src)
    assert.deepEqual(result.typed.fixes, [])
    assert.equal(result.typed.errorsLeft, 3)
  })

  test('without this SDK among the app\'s packages the step does not run, and the report says so', async () => {
    const { result, report } = await run({ 'tsconfig.json': tsconfig({}), 'src/a.ts': [
      "import { template } from '@proveanything/smartlinks'",
      'export const all = async (c: string) => (await template.getAll(c)).length',
      '',
    ].join('\n') })
    assert.equal(result.typed.ran, false)
    assert.match(result.typed.why, /SDK 3 is not installed/)
    assert.match(report, /The type-led fixes .* did not run: SDK 3 is not installed in the app/)
    // The first step's work stands on its own.
    assert.match(read('src/a.ts'), /templates\.admin\.list\(\{ collectionId: c \}\)\)\.length/)
  })

  test('a host with SDK 3 under a second name, its own code on SDK 2: the step does not run', async () => {
    // Portal and Hub carry both. Their code is checked against the SDK it imports, which is SDK 2 until that moves.
    const { result } = await run({
      'tsconfig.json': tsconfig({ '@proveanything/smartlinks': ['./sdk2/index.d.ts'], '@proveanything/smartlinks-v3': [sdk] }),
      'sdk2/package.json': JSON.stringify({ name: '@proveanything/smartlinks', version: '2.2.49' }),
      'sdk2/index.d.ts': 'export declare const template: { getAll(c: string): Promise<{ id: string }[]> }\n',
      'src/a.ts': [
        "import { template } from '@proveanything/smartlinks'",
        'export const all = async (c: string) => (await template.getAll(c)).length',
        '',
      ].join('\n'),
    })
    assert.equal(result.typed.ran, false)
    assert.match(result.typed.why, /the app has SDK 2\.2\.49 installed, not SDK 3/)
  })

  test('a list result copied with its rows changed keeps them in `items`: the key is renamed with the read', async () => {
    const { result } = await run({ 'tsconfig.json': tsconfig(), 'src/copy.ts': [
      "import { app } from '@proveanything/smartlinks'",
      'export async function marked(c: string, appId: string) {',
      '  const old = await app.records.list(c, appId, { limit: 5 }, true)',
      '  const next = { ...old, data: old.data.map((r) => ({ ...r, seen: true })) }',
      '  return { next, mine: { data: old.data.length } }',
      '}',
      '',
    ].join('\n') })
    const src = read('src/copy.ts')
    assert.match(src, /\{ \.\.\.old, items: old\.items\.map/)
    assert.match(src, /mine: \{ data: old\.items\.length \}/) // the app's own object keeps its own key
    assert.equal(result.typed.errorsLeft, 0)
  })

  test('a list handed to a component: what is in the braces is mended, never the attribute\'s name', async () => {
    const { result } = await run({ 'tsconfig.json': tsconfig().replace('"strict"', '"jsx":"preserve","strict"'), 'src/table.tsx': [
      "import { template } from '@proveanything/smartlinks'",
      'declare global { namespace JSX { interface Element {} interface IntrinsicElements { div: object } } }',
      'type Row = { id: string }',
      'const Table = (_: { data: Row[] | undefined; rows?: Row[] }): JSX.Element => <div />',
      'type Query<T> = { data: T | undefined }',
      'export function Page({ q }: { q: Query<Awaited<ReturnType<typeof load>>> }) {',
      '  const { data: templates } = q',
      '  return <Table data={templates} />',
      '}',
      'export const load = async (c: string) => { const found = await template.getAll(c); return found }',
      '',
    ].join('\n') })
    const src = read('src/table.tsx')
    assert.match(src, /<Table data=\{templates\?\.items\} \/>/)
    assert.equal(result.typed.errorsLeft, 0)
  })

  test('an app that does not check for missing values: a list handed on before it has arrived is read with `?.`', async () => {
    const loose = tsconfig().replace('"strict":true', '"strict":false')
    assert.notEqual(loose, tsconfig())
    const { result } = await run({ 'tsconfig.json': loose, 'src/loose.ts': [
      "import { template } from '@proveanything/smartlinks'",
      'type Row = { id: string }',
      'export const load = async (c: string) => { const found = await template.getAll(c); return found }',
      'type Query<T> = { data: T | undefined }',
      'const show = (rows: Row[]) => rows',
      'export function page(q: Query<Awaited<ReturnType<typeof load>>>) {',
      '  const { data: templates } = q',
      '  return show(templates)',
      '}',
      'export async function now(c: string) { const rows = await template.getAll(c); return show(rows) }',
      '',
    ].join('\n') })
    const src = read('src/loose.ts')
    assert.match(src, /return show\(templates\?\.items\)/)
    assert.match(src, /const rows = \(await \w+\.admin\.list\(\{ collectionId: c \}\)\)\.items; return/) // asked for here: it is there
    assert.equal(result.typed.errorsLeft, 0)
  })

  test('a list put in an object by its own name alone is written out, so the name stays', async () => {
    const { result } = await run({ 'tsconfig.json': tsconfig(), 'src/short.ts': [
      "import { template } from '@proveanything/smartlinks'",
      'type Row = { id: string }',
      'export const load = async (c: string) => { const found = await template.getAll(c); return found }',
      'export function state(rows: Awaited<ReturnType<typeof load>>): { rows: Row[] } {',
      '  return { rows }',
      '}',
      '',
    ].join('\n') })
    assert.match(read('src/short.ts'), /return \{ rows: rows\.items \}/)
    assert.equal(result.typed.errorsLeft, 0)
  })

  test('types: false leaves the step out', async () => {
    fs.rmSync(dir, { recursive: true, force: true })
    write('tsconfig.json', tsconfig())
    write('src/a.ts', "import { template } from '@proveanything/smartlinks'\nexport const all = async (c: string) => (await template.getAll(c)).length\n")
    const { upgradeApp } = await load
    const result = upgradeApp({ dir, major: '3', write: true, types: false })
    assert.equal(result.typed.ran, false)
    assert.match(read('src/a.ts'), /\)\)\.length/)
  })
})

// What the first step learned from moving real apps in one go (the trial in upgrade-trial/).
describe('smartlinks-upgrade: what an app\'s own habits need', () => {
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-upgrade-habits-')) })
  after(() => { fs.rmSync(dir, { recursive: true, force: true }) })

  test('a cast on the whole argument stays on the whole argument', async () => {
    await run({ 'src/a.ts': [
      "import { app } from '@proveanything/smartlinks'",
      'export async function save(c: string, appId: string, id: string, cfg: Record<string, unknown>, built: object) {',
      '  await app.records.update(c, appId, id, { data: cfg } as never, true)',
      '  await app.records.update(c, appId, id, built as any, true)',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/a.ts'), [
      "import { app } from '@proveanything/smartlinks'",
      'export async function save(c: string, appId: string, id: string, cfg: Record<string, unknown>, built: object) {',
      '  await app.records.admin.update(id, { collectionId: c, appId, data: cfg } as never)',
      '  await app.records.admin.update(id, { ...built, collectionId: c, appId } as any)',
      '}',
      '',
    ].join('\n'))
  })

  test('a key the object already holds with the same value is said once; with another value a person looks', async () => {
    const { work } = await run({ 'src/b.ts': [
      "import { interactions } from '@proveanything/smartlinks'",
      'export async function send(collectionId: string, other: string) {',
      "  await interactions.submitPublicEvent(collectionId, { collectionId, interactionId: 'x' })",
      "  await interactions.submitPublicEvent(collectionId, { collectionId: other, interactionId: 'x' })",
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/b.ts'), [
      "import { interactions } from '@proveanything/smartlinks'",
      'export async function send(collectionId: string, other: string) {',
      "  await interactions.submitPublicEvent({ collectionId, interactionId: 'x' })",
      "  await interactions.submitPublicEvent(collectionId, { collectionId: other, interactionId: 'x' })",
      '}',
      '',
    ].join('\n'))
    assert.deepEqual(work.filter((w) => w.kind === 'by-hand').map((w) => [w.name, w.line]), [['interactions.submitPublicEvent', 4]])
  })

  test('an option the API never read is taken out, and the report says which', async () => {
    const { report, work } = await run({ 'src/c.ts': [
      "import { contact } from '@proveanything/smartlinks'",
      'export async function make(collectionId: string, appId: string, email: string, uid: string, more: { source: string }) {',
      '  await contact.publicUpsert(collectionId, {',
      '    email,',
      '    userId: uid,',
      '    source: appId,',
      '  })',
      '  await contact.publicUpsert(collectionId, { userId: uid, email })',
      '  await contact.publicUpsert(collectionId, { email, source: appId })',
      '  await contact.publicUpsert(collectionId, more)',
      '}',
      '',
    ].join('\n') })
    assert.equal(read('src/c.ts'), [
      "import { contacts } from '@proveanything/smartlinks'",
      'export async function make(collectionId: string, appId: string, email: string, uid: string, more: { source: string }) {',
      '  await contacts.upsert({',
      '    collectionId,',
      '    email,',
      '  })',
      '  await contacts.upsert({ collectionId, email })',
      '  await contacts.upsert({ collectionId, email })',
      '  await contacts.upsert({ ...more, collectionId })',
      '}',
      '',
    ].join('\n'))
    assert.match(report, /Options the API never read, taken out/)
    assert.equal(work.filter((w) => w.kind === 'dropped').length, 4)
    // Options built somewhere else that hold one: a person looks.
    assert.deepEqual(work.filter((w) => w.kind === 'option-check').map((w) => [w.line, w.option]), [[10, 'source']])
  })

  test('an admin option on a call that has one route goes, whatever the flag says', async () => {
    await run({ 'src/d.ts': [
      "import { appConfiguration } from '@proveanything/smartlinks'",
      'export const save = (collectionId: string, appId: string, config: object, isAdmin: boolean) =>',
      '  appConfiguration.setConfig({ collectionId, appId, config, admin: isAdmin })',
      '',
    ].join('\n') })
    assert.equal(read('src/d.ts'), [
      "import { appConfiguration } from '@proveanything/smartlinks'",
      'export const save = (collectionId: string, appId: string, config: object, isAdmin: boolean) =>',
      '  appConfiguration.admin.setConfig({ collectionId, appId, config })',
      '',
    ].join('\n'))
  })

  test('a removed type that was a list of something is written out as ListResult<…>, with its imports', async () => {
    const { work } = await run({
      'src/f.ts': [
        "import type { ContactListResponse, InteractionTypeList, ContactResponse } from '@proveanything/smartlinks'",
        'export type Found = { contacts: ContactListResponse; kinds: InteractionTypeList; one: ContactResponse }',
        'export const empty = (): ContactListResponse => ({ items: [], nextCursor: null })',
        '',
      ].join('\n'),
      // Handed on under its own name, or `Contact` already something else here: a person does these.
      'src/g.ts': [
        "import type { ContactListResponse } from '@proveanything/smartlinks'",
        'export type { ContactListResponse }',
        'export type Page = ContactListResponse',
        '',
      ].join('\n'),
      'src/h.ts': [
        "import type { ContactListResponse } from '@proveanything/smartlinks'",
        'type Contact = { name: string }',
        'export type Page = { mine: Contact; all: ContactListResponse }',
        '',
      ].join('\n'),
    })
    assert.equal(read('src/f.ts'), [
      "import type { ListResult, AdminInteractionType, Contact } from '@proveanything/smartlinks'",
      'export type Found = { contacts: ListResult<Contact>; kinds: ListResult<AdminInteractionType>; one: Contact }',
      'export const empty = (): ListResult<Contact> => ({ items: [], nextCursor: null })',
      '',
    ].join('\n'))
    assert.deepEqual(work.filter((w) => w.kind === 'removed').map((w) => [w.file, w.line, w.name]), [['src/g.ts', 3, 'ContactListResponse'], ['src/h.ts', 3, 'ContactListResponse']])
    assert.match(read('src/g.ts'), /export type Page = ContactListResponse/)
    assert.match(read('src/h.ts'), /all: ContactListResponse/)
  })

  test('the row type the table names for each removed list type is one the SDK exports', async () => {
    // A stale name here would be written into an app's code by the test above's step.
    const { loadTable } = await load
    const typesDir = path.resolve(__dirname, '../src/types')
    const source = fs.readdirSync(typesDir).filter((f) => f.endsWith('.ts')).map((f) => fs.readFileSync(path.join(typesDir, f), 'utf8')).join('\n')
    const missing: string[] = []
    for (const c of loadTable('3').changes) {
      const m = c.what === 'type' && c.kind === 'removed' ? /^ListResult<([A-Za-z0-9_]+)>$/.exec(c.to || '') : null
      if (!m || /^(string|number|boolean|any|unknown|T)$/.test(m[1])) continue
      if (!new RegExp(`export (?:interface|type|class|enum) ${m[1]}\\b`).test(source)) missing.push(`${c.name} → ${c.to}`)
    }
    assert.deepEqual(missing, [])
  })

  test('a removed name that is imported and never used loses its import', async () => {
    await run({ 'src/i.ts': [
      "import type { ContactResponse, ContactListResponse } from '@proveanything/smartlinks'",
      "import { evaluateCondition } from '@proveanything/smartlinks'",
      'export type One = ContactResponse',
      '',
    ].join('\n') })
    assert.equal(read('src/i.ts'), [
      "import type { Contact } from '@proveanything/smartlinks'",
      'export type One = Contact',
      '',
    ].join('\n'))
  })

  test('a renamed type that is imported only to be handed on keeps its old name here', async () => {
    await run({ 'src/e.ts': [
      "import type { PublicContactUpsertResponse, ContactResponse as C } from '@proveanything/smartlinks'",
      'export type { PublicContactUpsertResponse }',
      'export type Mine = C',
      '',
    ].join('\n') })
    assert.equal(read('src/e.ts'), [
      "import type { PublicContactUpsertResult as PublicContactUpsertResponse, Contact as C } from '@proveanything/smartlinks'",
      'export type { PublicContactUpsertResponse }',
      'export type Mine = C',
      '',
    ].join('\n'))
  })
})

describe('smartlinks-upgrade: what the first app moved in full turned up', () => {
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-upgrade-')) })
  after(() => { fs.rmSync(dir, { recursive: true, force: true }) })
  const again = async () => { const { upgradeApp, leftToDo } = await load; const result = upgradeApp({ dir, major: '3', types: false }); return { result, left: leftToDo(result), work: result.work as any[] } }
  const places = (work: any[], kind: string) => work.filter((w) => w.kind === kind).map((w) => [w.file, w.line, w.name])
  const manifest = (reads: string[]) => JSON.stringify({ meta: { sharedDependencies: 'v8' }, data: reads.map((list) => ({ list })) }, null, 1)

  test('a call already moved, with its options passed through the app\'s own helper, is left as it is', async () => {
    const src = [
      "import { all, products, userGroups, translations } from '@proveanything/smartlinks'",
      "import { given } from './given'",
      'const only = <T extends object>(o: T): T => o',
      'export const every = (collectionId: string) => all((cursor) => products.admin.list(given({ collectionId, limit: 1000, cursor })))',
      'export const people = (collectionId: string, userGroupId: string) => userGroups.admin.members(only({ collectionId, userGroupId, limit: 200 }))',
      'export const edit = (collectionId: string, id: string, translatedText: string) => translations.admin.update(id, given({ collectionId, translatedText }))',
      '',
    ].join('\n')
    const { result } = await run({ 'src/moved.ts': src, 'src/given.ts': 'export const given = (o: any) => o\n' })
    assert.equal(read('src/moved.ts'), src)
    assert.deepEqual(result.files, [])

    // A helper that gives back an id is still the old call's first argument.
    await run({ 'src/old.ts': [
      "import { product } from '@proveanything/smartlinks'",
      'const idOf = (o: { collectionId: string }): string => o.collectionId',
      'export const list = (collectionId: string) => product.list(idOf({ collectionId }))',
      '',
    ].join('\n') })
    assert.match(read('src/old.ts'), /products\.list\(\{ collectionId: idOf\(\{ collectionId \}\) \}\)/)
  })

  test('an old name in the guide or the manifest is still listed after a run has moved the code', async () => {
    const { work } = await run({
      '.smartlinks-upgrade.json': JSON.stringify({ sdk: '3.0.0-alpha.41' }),
      'public/app.admin.json': JSON.stringify({ kpis: [{ compute: "SL.interactions.publicCountsByOutcome(collectionId, { appId: 'x' })" }] }),
      'public/ai-guide.md': [
        'Count with `SL.interactions.publicCountsByOutcome(collectionId, { appId })`.',
        'Set up with `SL.interactions.create(collectionId, { id })`.',
        // SDK 3's own names and shapes, one of them a name another call had before.
        'Then `SL.interactions.countsByOutcome({ collectionId, body: { appId } })`',
        'and `SL.interactions.admin.create({ collectionId, id })`.',
        '',
      ].join('\n'),
    }, { write: false })
    assert.deepEqual(places(work, 'untyped'), [
      ['public/app.admin.json', 1, 'interactions.publicCountsByOutcome'],
      ['public/ai-guide.md', 1, 'interactions.publicCountsByOutcome'],
      ['public/ai-guide.md', 2, 'interactions.create'],
    ])
  })

  test('calls written as text in the manifest are listed while they are in the SDK 2 form, and not after', async () => {
    const old = [
      "SL.app.records.list(collectionId, 'community', { recordType: 'thread', sort: 'startsAt:desc', limit: 20 })",
      "SL.functions.call(collectionId, 'pressCounter')",
      'SL.product.get(collectionId, productId)',
      'SL.products.get(collectionId, productId)',
    ]
    const { work, report } = await run({ 'public/app.manifest.json': manifest(old) }, { write: false })
    assert.deepEqual(places(work, 'untyped').map((p) => p[2]), ['app.records.list', 'functions.call', 'product.get', 'products.get'])
    assert.match(report, /`functions\.call` Written as text, so no type-check sees it\. Write it as `SL\.functions\.call\(name, \{ collectionId, body, … \}\)`/)

    const moved = [
      "SL.app.records.list({ collectionId, appId: 'community', recordType: 'thread', orderBy: [{ startsAt: 'desc' }], limit: 20 })",
      "SL.app.records.list({ collectionId, appId: 'community', parentId: <thread record id>, limit: 50 }) then page.items",
      "SL.functions.call('pressCounter', { collectionId })",
      'SL.products.get(productId, { "collectionId": collectionId })',
      'SL.products.get(…)',
      "SL.appConfiguration.getConfig({ collectionId, appId: 'community' }) then config.categories",
    ]
    await run({ 'public/app.manifest.json': manifest(moved) })
    const { left, work: none } = await again()
    assert.deepEqual(none, [])
    assert.equal(left, 0) // `--check` exits 0
  })

  test('a call in the manifest that was half moved is still listed: a word that went, a bracket that never closes', async () => {
    const { work } = await run({ 'public/app.manifest.json': manifest([
      "SL.app.records.list({ collectionId, appId: 'community', sort: 'startsAt:desc' })",
      "SL.app.records.list({ collectionId, appId: 'community', status: 'active' })",
      'SL.products.get(productId, { collectionId',
    ]) }, { write: false })
    const notes = work.filter((w) => w.kind === 'untyped').map((w) => w.note)
    assert.equal(notes.length, 3)
    assert.match(notes[0], /passes `sort`, which is gone/)
    assert.match(notes[1], /passes `status`/)
    assert.match(notes[2], /never closes/)
  })

  test('the AI guide is read for calls too, and there a note settles one', async () => {
    const { work } = await run({ 'public/ai-guide.md': [
      "Don't guess: `SL.products.get(collectionId, productId)` answers one.",
      '`SL.products.get(productId, { collectionId })` is the new form.',
      '<!-- sl-upgrade: ok shows the old form on purpose -->',
      '`SL.products.get(collectionId, productId)`',
      '',
    ].join('\n') }, { write: false })
    assert.deepEqual(places(work, 'untyped'), [['public/ai-guide.md', 1, 'products.get']])
  })

  test('saveWith.method in app.admin.json is moved, by its new name or to its twin in `.admin`', async () => {
    const admin = (setup: string, rows: string) => `{
  "setup": { "saveWith": { "method": "${setup}", "scope": "collection", "admin": true, "note": "Keep \\"method\\" as it is" } },
  "import": {
    "saveWith": {
      "method": "${rows}",
      "admin": true
    }
  }
}
`
    const { result } = await run({ 'public/app.admin.json': admin('SL.appConfiguration.setConfig', 'app.records.create') })
    assert.equal(read('public/app.admin.json'), admin('SL.appConfiguration.admin.setConfig', 'app.records.admin.create'))
    assert.deepEqual(result.changed, ['public/app.admin.json'])
    const second = await again()
    assert.deepEqual(second.result.files, [])
    assert.equal(second.left, 0)

    // Two named at once; and an app whose code was moved by an earlier version of this script.
    write('public/app.admin.json', admin('SL.authKit.create / SL.authKit.update', 'SL.appConfiguration.setConfig'))
    const { upgradeApp } = await load
    upgradeApp({ dir, major: '3', write: true, types: false, from: '3.0.0-alpha.24' })
    assert.equal(read('public/app.admin.json'), admin('SL.authKit.admin.create / SL.authKit.admin.update', 'SL.appConfiguration.admin.setConfig'))
  })

  test('saveWith.method: a public save stays public, and a call that is gone is listed', async () => {
    const text = (method: string, admin: boolean) => JSON.stringify({ setup: { saveWith: { method, scope: 'collection', admin } } }, null, 2)
    await run({ 'public/app.admin.json': text('SL.app.records.create', false) })
    assert.equal(read('public/app.admin.json'), text('SL.app.records.create', false))
    const { work } = await run({ 'public/app.admin.json': text('SL.site.ready', true) }, { write: false })
    assert.deepEqual(places(work, 'removed'), [['public/app.admin.json', 4, 'site.ready']])
  })

  const HELD = [
    "import * as SL from '@proveanything/smartlinks'",
    'export async function ask(admin: boolean, c: string, fn: string) {',
    '  const call = admin ? SL.functions.callAdmin : SL.functions.call',
    '  const out = await call<any>(c, fn, { do: 1 }, { appId: "a" })',
    '  return out',
    '}',
    '',
  ]
  test('a call through a variable that holds one of two functions is listed where it is made, until its arguments are moved', async () => {
    const { work, report } = await run({ 'src/ask.ts': HELD.join('\n') })
    assert.match(read('src/ask.ts'), /admin \? SL\.functions\.admin\.call : SL\.functions\.call\n/)
    assert.deepEqual(places(work, 'by-hand').map((p) => p.slice(0, 2)), [['src/ask.ts', 4]])
    assert.match(report, /held in a variable, so the script can't move its arguments\. Write it as `functions\./)
    // The report is not only the first run's.
    assert.equal((await again()).left, 1)
    write('src/ask.ts', read('src/ask.ts').replace('(c, fn, { do: 1 }, { appId: "a" })', '(fn, { collectionId: c, appId: "a", body: { do: 1 } })'))
    assert.equal((await again()).left, 0)
  })

  test('held calls: called on the spot, in a `let`, behind `||`; one function under another name is moved as before', async () => {
    const { work } = await run({ 'src/h.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'export const a = (admin: boolean, c: string) => (admin ? SL.functions.callAdmin : SL.functions.call)(c, "f")',
      'export function b(c: string) { let get = SL.products.get; return get(c, "p") }',
      'export function d(c: string, mine?: any) { const get = mine || SL.products.get; return get(c, "p") }',
      'export function e(c: string) { const get = SL.products.get; return get(c, "p") }',
      '',
    ].join('\n') })
    assert.deepEqual(places(work, 'by-hand').map((p) => p[1]), [2, 3, 4])
    assert.match(read('src/h.ts'), /const get = SL\.products\.get; return get\("p", \{ collectionId: c \}\)/)
  })

  test('a function handed on without being called is listed where it is handed on; one only asked about is not', async () => {
    const { work } = await run({ 'src/v.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'export const api = { load: SL.products.get }',
      '// sl-upgrade: ok its caller passes the new shape',
      'export const api2 = { load: SL.products.get }',
      "export const has = typeof SL.products.get === 'function'",
      'export const also = SL.products.get ? 1 : 2',
      'export const maybe = SL.products.get && true',
      'const { get } = SL.products',
      'export const one = (c: string) => get("p", { collectionId: c })',
      'declare const expect: any, vi: any',
      'expect(SL.products.get).toHaveBeenCalled()',
      'vi.mocked(SL.products.get).mockResolvedValue(null);',
      '(SL.products.get as any).mockResolvedValue(null)',
      '',
    ].join('\n') })
    assert.deepEqual(places(work, 'by-hand'), [['src/v.ts', 2, 'products.get']])
  })

  test('`status` goes from a public list of records, which never read it, and stays on the business\'s', async () => {
    const { work, report } = await run({ 'src/r.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      "export const a = (c: string) => SL.app.records.list(c, 'faq', { recordType: 'q', status: 'active', limit: 5 })",
      "export const b = (c: string) => SL.app.records.list(c, 'faq', { status: 'draft', limit: 5 }, true)",
      "export const d = (c: string) => SL.app.cases.list(c, 'faq', { status: 'open', limit: 5 })",
      '',
    ].join('\n') })
    const now = read('src/r.ts').split('\n')
    assert.match(now[1], /records\.list\(\{ collectionId: c, appId: 'faq', recordType: 'q', limit: 5 \}\)/)
    assert.match(now[2], /records\.admin\.list\(\{ collectionId: c, appId: 'faq', status: 'draft', limit: 5 \}\)/)
    assert.match(now[3], /status: 'open'/)
    assert.deepEqual(work.filter((w) => w.kind === 'dropped').map((w) => [w.line, w.option]), [[2, 'status']])
    assert.match(report, /public list always returns active records, and refuses `status`/)
  })

  test('`status` on a list that is the business\'s at times is never taken out: a person looks, now and on the next run', async () => {
    await run({ 'src/s.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      "export const a = (c: string, isAdmin: boolean) => SL.app.records.list(c, 'faq', { status: 'draft', limit: 5 }, isAdmin)",
      '',
    ].join('\n') })
    assert.match(read('src/s.ts'), /adminIf\(isAdmin\)\.list\(\{ collectionId: c, appId: 'faq', status: 'draft', limit: 5 \}\)/)
    const { work, left } = await again()
    assert.deepEqual(work.filter((w) => w.kind === 'option').map((w) => [w.line, w.option]), [[2, 'status']])
    assert.equal(left, 1)
    write('src/s.ts', read('src/s.ts').replace("status: 'draft'", "...(isAdmin ? { status: 'draft' } : {})"))
    assert.equal((await again()).left, 0)
  })

  test('options built elsewhere that may carry `status` are listed until a person notes them', async () => {
    const lines = [
      "import * as SL from '@proveanything/smartlinks'",
      'interface F { status?: string; recordType?: string; limit: number }',
      "export const a = (c: string, f: F) => SL.app.records.list(c, 'faq', f)",
      '',
    ]
    await run({ 'src/f.ts': lines.join('\n') })
    const first = await again()
    assert.deepEqual(first.work.filter((w) => w.kind === 'option-check').map((w) => [w.line, w.option]), [[3, 'status']])
    write('src/f.ts', read('src/f.ts').replace('export const a', '// sl-upgrade: ok status is never set here\nexport const a'))
    assert.deepEqual((await again()).work.filter((w) => w.kind === 'option-check'), [])
  })

  test('no example in the type docs or the guides is written the SDK 2 way', async () => {
    const root = path.resolve(__dirname, '..')
    const { indexTable, loadTable } = await load
    const { callsToMove } = await importESM(pathToFileURL(path.join(root, 'scripts/lib/upgrade-text.mjs')).href)
    // As for an app already moved: a name that changed hands during the alphas is its new owner's.
    const idx = indexTable(loadTable('3'), '999.0.0')
    // Say in words that a call is gone, or show both forms.
    const SHOWS_OLD = new Set(['docs/upgrading-to-3.md', 'docs/site-seo.md'])
    // Written from the comments in src by the build.
    const GENERATED = /^docs\/(API_SUMMARY\.md|reference\/)/
    const walk = (d: string): string[] => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]))
    const bad: string[] = []
    for (const f of [...walk('src'), ...walk('docs')]) {
      if (!/\.(ts|md)$/.test(f) || SHOWS_OLD.has(f) || GENERATED.test(f)) continue
      // A comment's own stars, so an example over several lines reads as code.
      const text = fs.readFileSync(path.join(root, f), 'utf8').replace(/^[ \t]*\*(?!\/)/gm, (m) => ' '.repeat(m.length))
      for (const c of callsToMove(idx, text)) bad.push(`${f}:${text.slice(0, c.index).split('\n').length} ${c.name}: ${c.note}`)
    }
    assert.deepEqual(bad, [])
  })
})

// Two real apps moved by an agent following Forge's step (27 Dec 2026). Every check was green straight after
// --write while calls were still wrong: the apps hid them from the type-check without ever writing `any` on
// the SDK. Each test here is one of those places.
describe('smartlinks-upgrade: calls hidden from the type-check without `any`', () => {
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-upgrade-')) })
  after(() => { fs.rmSync(dir, { recursive: true, force: true }) })
  const left = async (result: any, id: string) => { const { passesOf } = await load; return passesOf(result, { write: true }).find((p: any) => p.id === id).left as any[] }

  test('`admin: true` inside an object cast `as never` moves like any other, and the call is listed as hidden', async () => {
    const { result } = await run({ 'src/a.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'type Opts = { collectionId: string; appId: string }',
      'export const read = async (opts: Opts) => (await SL.appConfiguration.getConfig({ ...opts, admin: true } as never)) ?? {}',
      'export const save = (collectionId: string, appId: string, config: object) => SL.appConfiguration.setConfig({ collectionId, appId, admin: true, config } as never)',
      '',
    ].join('\n') })
    assert.equal(read('src/a.ts'), [
      "import * as SL from '@proveanything/smartlinks'",
      'type Opts = { collectionId: string; appId: string }',
      'export const read = async (opts: Opts) => (await SL.appConfiguration.admin.getConfig({ ...opts } as never)) ?? {}',
      'export const save = (collectionId: string, appId: string, config: object) => SL.appConfiguration.admin.setConfig({ collectionId, appId, config } as never)',
      '',
    ].join('\n'))
    const hidden = await left(result, 'untyped')
    assert.deepEqual(hidden.map((w) => [w.line, w.name]), [[3, 'appConfiguration.admin.getConfig'], [4, 'appConfiguration.admin.setConfig']])
    assert.match(hidden[0].hidden, /as never/)
  })

  test('options that may carry `admin`, passed through a cast, are a person\'s to look at', async () => {
    const { result } = await run({ 'src/a.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'export const read = (opts: { collectionId: string; appId: string; admin?: boolean }) => SL.appConfiguration.getConfig(opts as never)',
      '',
    ].join('\n') })
    assert.deepEqual((await left(result, 'replace')).map((w) => [w.line, w.name, w.kind]), [[2, 'appConfiguration.getConfig', 'by-hand']])
  })

  test('a list whose options are cast away: the option that went is still seen, and the lists pass is not finished', async () => {
    const { result } = await run({ 'src/a.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'export async function types(collectionId: string, offset: number) {',
      '  const res = (await SL.products.query(collectionId, { page: { limit: 200, offset } } as never, true)) as unknown',
      '  return res',
      '}',
      '',
    ].join('\n') })
    const lists = await left(result, 'lists')
    assert.equal(lists.length, 1)
    assert.equal(lists[0].name, 'products.admin.search')
    assert.deepEqual(lists[0].passes, ['page.limit', 'page.offset'])
    assert.equal(lists[0].untyped, true)
    assert.match(lists[0].hidden, /as never/)
  })

  test('a list whose answer is cast through `unknown` is not finished by the type-check', async () => {
    const { result, report } = await run({ 'src/a.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'type Asset = { id: string; deleted?: boolean }',
      'export async function assets(c: string, p: string) {',
      '  return ((await SL.proof.getByProduct(c, p)) as unknown as Asset[]).filter((a) => !a.deleted)',
      '}',
      'export async function typed(c: string, p: string) {',
      '  return (await SL.proof.getByProduct(c, p, { limit: 50 })).items',
      '}',
      '',
    ].join('\n') })
    const lists = await left(result, 'lists')
    assert.deepEqual(lists.map((w) => [w.line, w.untyped]), [[4, true]])
    assert.match(lists[0].hidden, /answer is cast `as unknown`/)
    assert.match(report, /hidden from the type-check/)
  })

  test('a list\'s answer kept in a name and read through a cast is hidden too', async () => {
    const { result } = await run({ 'src/a.ts': [
      "import { app } from '@proveanything/smartlinks'",
      'export async function threads(collectionId: string, appId: string) {',
      '  const result = await app.threads.list(collectionId, appId, { limit: 20 })',
      '  return (result as any).items ?? (result as any).data ?? result',
      '}',
      'export async function fine(collectionId: string, appId: string) {',
      '  const result = await app.threads.list(collectionId, appId, { limit: 20 })',
      '  return result.items',
      '}',
      '',
    ].join('\n') })
    const lists = await left(result, 'lists')
    assert.deepEqual(lists.map((w) => w.line), [3])
    assert.match(lists[0].hidden, /read through `result as any`/)
  })

  test('a list\'s answer handed to the app\'s own helper that takes anything is hidden too', async () => {
    const { result } = await run({ 'src/a.ts': [
      "import { app } from '@proveanything/smartlinks'",
      'type Page = { data?: any[]; items?: any[] }',
      'const itemsOf = (page: unknown): any[] => (page as Page)?.data ?? []',
      'function typed(page: { items: unknown[] }) { return page.items }',
      'export async function threads(collectionId: string, appId: string) {',
      '  return itemsOf(await app.threads.list(collectionId, appId, { limit: 20 }))',
      '}',
      'export async function cases(collectionId: string, appId: string) {',
      '  return itemsOf(await app.cases.list(collectionId, appId, { limit: 20 }).catch(() => []))',
      '}',
      'export async function fine(collectionId: string, appId: string) {',
      '  return typed(await app.threads.list(collectionId, appId, { limit: 20 }))',
      '}',
      '',
    ].join('\n') })
    const lists = await left(result, 'lists')
    assert.deepEqual(lists.map((w) => w.line), [6, 9])
    for (const w of lists) assert.match(w.hidden, /handed to `itemsOf`, which takes `unknown`/)
  })

  test('options built in an object that can hold anything: the options that went are read where it is set', async () => {
    const { result } = await run({ 'src/a.ts': [
      "import { app } from '@proveanything/smartlinks'",
      'export async function threads(collectionId: string, appId: string, sort: string, offset: number) {',
      '  const params: { [key: string]: any } = { status: "open", sort, limit: 20, offset }',
      '  return app.threads.list(collectionId, appId, params)',
      '}',
      'export async function spread(collectionId: string, appId: string, sort: string) {',
      '  const params: { [key: string]: any } = { sort }',
      '  return app.threads.list(collectionId, appId, { ...params, limit: 5 })',
      '}',
      'export async function typed(collectionId: string, appId: string) {',
      '  const params: { status: string; limit: number } = { status: "open", limit: 20 }',
      '  return app.threads.list(collectionId, appId, params)',
      '}',
      '',
    ].join('\n') })
    const lists = await left(result, 'lists')
    assert.deepEqual(lists.map((w) => w.line), [4, 8])
    assert.ok(lists[0].passes.includes('sort') && lists[0].passes.includes('offset'), `passes ${lists[0].passes}`)
    assert.match(lists[0].hidden, /hold anything/)
    assert.ok(lists[1].passes.includes('sort'))
  })

  test('a build script that names the SDK\'s global as `SL` in a pair is found', async () => {
    const { result } = await run({
      'src/a.ts': "import { products } from '@proveanything/smartlinks'\nexport const one = (id: string, c: string) => products.get(id, { collectionId: c })\n",
      'scripts/shared-deps.mjs': "export const SHARED = [\n  ['react', 'React'],\n  ['@proveanything/smartlinks', 'SL'],\n]\n",
    })
    const errors = await left(result, 'errors')
    assert.deepEqual(errors.map((w) => [w.file, w.line, w.name]), [['scripts/shared-deps.mjs', 3, 'shared dependencies']])
  })

  test('the report names the type-check a Vite app really has, and only the notes about what the app uses', async () => {
    const { report, result } = await run({
      'tsconfig.json': '{ "files": [], "references": [{ "path": "./tsconfig.app.json" }] }',
      'tsconfig.app.json': '{ "compilerOptions": { "noEmit": true, "strict": true, "skipLibCheck": true }, "include": ["src"] }',
      'src/a.ts': "import { app, appConfiguration } from '@proveanything/smartlinks'\nexport const list = (c: string, a: string) => app.threads.list(c, a)\nexport const cfg = (c: string, a: string) => appConfiguration.getConfig({ collectionId: c, appId: a, admin: true })\n",
    })
    assert.match(report, /npx tsc --noEmit -p tsconfig\.app\.json/)
    const shown = (name: string) => result.behaviour.find((b: any) => b.name === name)
    assert.equal(shown('error codes').applies, true)
    assert.equal(shown('appConfiguration.admin.getConfig').applies, true)
    assert.deepEqual(shown('appConfiguration.admin.getConfig').at, { file: 'src/a.ts', line: 3 })
    assert.equal(shown('realtime.onChange').applies, false)
    assert.doesNotMatch(report, /\*\*realtime\.onChange/)
    assert.match(report, /more notes? left out/)
  })
})

// An admin app that reaches the SDK through names of its own (`const contactApi = (SL as any).contact`,
// one per group, at the top of each hooks file). The script followed such a name to see which call it was
// and moved the call (`contactApi.list(c)` → `contactApi.admin.list({ collectionId: c })`), but left the
// name pointing at a group SDK 3 no longer has. The next run knew no `contact.admin.list`, so it said
// nothing: every pass clean, the type-check clean (the name is `any`), and no contact call that worked.
describe('smartlinks-upgrade: a group of calls the app holds under a name of its own', () => {
  before(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-upgrade-')) })
  after(() => { fs.rmSync(dir, { recursive: true, force: true }) })
  const again = async () => { const { upgradeApp, passesOf, leftToDo } = await load; const result = upgradeApp({ dir, major: '3', types: false }); return { result, work: result.work as any[], left: Object.fromEntries(passesOf(result).map((p: any) => [p.id, p.left.length])) as Record<string, number>, total: leftToDo(result) as number } }
  const byHand = (work: any[]) => work.filter((w) => w.kind === 'by-hand').map((w) => [w.file, w.line, w.name])

  test('a renamed group is renamed where the app takes it from the SDK: through `any`, typed, and taken apart', async () => {
    const { work } = await run({ 'src/a.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'const contactApi = (SL as any).contact',
      'const typed = SL.template',
      'const { product, tags } = SL',
      'const { proof: mine } = SL',
      'export const list = (c: string) => contactApi.list(c, { limit: 10 })',
      'export const tpl = (c: string) => typed.getAll(c)',
      'export const p = (c: string, id: string) => product.get(c, id)',
      'export const q = (c: string) => mine.list(c)',
      'export const t = (c: string) => tags.list(c)',
      '',
    ].join('\n') })
    assert.equal(read('src/a.ts'), [
      "import * as SL from '@proveanything/smartlinks'",
      'const contactApi = (SL as any).contacts',
      'const typed = SL.templates',
      'const { products: product, tags } = SL',
      'const { proofs: mine } = SL',
      'export const list = (c: string) => contactApi.admin.list({ collectionId: c, limit: 10 })',
      'export const tpl = (c: string) => typed.admin.list({ collectionId: c })',
      'export const p = (c: string, id: string) => product.get(id, { collectionId: c })',
      'export const q = (c: string) => mine.list({ collectionId: c })',
      'export const t = (c: string) => tags.admin.list({ collectionId: c })',
      '',
    ].join('\n'))
    // Nothing is left for a person to rename: the script did it where the name is set.
    assert.deepEqual(byHand(work), [])
    // A second run finds the app as it left it.
    const second = await again()
    assert.deepEqual(second.result.changed, [])
    assert.equal(second.left.automatic + second.left.replace, 0)
  })

  test('a group set in one of the app\'s files and used in another is renamed in the file that sets it', async () => {
    const { work } = await run({
      'src/lib/sl.ts': "import * as SL from '@proveanything/smartlinks'\nexport const proofApi = (SL as any).proof\nexport const { contact } = SL\n",
      'src/b.ts': "import { proofApi, contact } from './lib/sl'\nexport const proofs = (c: string) => proofApi.list(c)\nexport const one = (c: string, id: string) => contact.get(c, id)\n",
    })
    assert.equal(read('src/lib/sl.ts'), "import * as SL from '@proveanything/smartlinks'\nexport const proofApi = (SL as any).proofs\nexport const { contacts: contact } = SL\n")
    assert.equal(read('src/b.ts'), "import { proofApi, contact } from './lib/sl'\nexport const proofs = (c: string) => proofApi.list({ collectionId: c })\nexport const one = (c: string, id: string) => contact.admin.get(id, { collectionId: c })\n")
    assert.deepEqual(byHand(work), [])
  })

  test('an app whose calls were moved and whose names were not: the names are renamed, and the run after is clean', async () => {
    // What an earlier version of this script left behind.
    const { work, result } = await run({ 'src/a.ts': [
      "import * as SL from '@proveanything/smartlinks'",
      'const contactApi = (SL as any).contact',
      'const templateApi = SL.template',
      'export const list = (c: string) => contactApi.admin.list({ collectionId: c, limit: 10 })',
      'export const dups = (c: string) => contactApi.admin.listDuplicates({ collectionId: c })',
      'export const tpl = (c: string) => templateApi.admin.list({ collectionId: c })',
      'export const direct = (c: string) => SL.contact.admin.list({ collectionId: c })',
      '',
    ].join('\n') })
    assert.deepEqual(result.changed, ['src/a.ts'])
    assert.match(read('src/a.ts'), /const contactApi = \(SL as any\)\.contacts\nconst templateApi = SL\.templates\n/)
    assert.match(read('src/a.ts'), /SL\.contacts\.admin\.list\(\{ collectionId: c \}\)/)
    assert.deepEqual(byHand(work), [])
    const second = await again()
    assert.deepEqual(second.result.changed, [])
    // Now that the names are SDK 3's, the lists behind them are seen again.
    assert.deepEqual(second.work.filter((w) => w.kind === 'list').map((w) => w.name).sort(), ['contacts.admin.list', 'contacts.admin.list', 'contacts.admin.listDuplicates', 'templates.admin.list'])
  })

  test('a group SDK 3 no longer has, reached through a name the script can\'t rename, is listed until it is', async () => {
    // Imported under one name, handed on under another, and used in a second file: the script won't rename an
    // import that is used as a value, and says so there. Until a person does, the call made through it is
    // listed too, by the name it has now.
    const files = {
      'src/lib/sl.ts': "import { contact as c } from '@proveanything/smartlinks'\nexport const contactApi = c\n",
      'src/b.ts': "import { contactApi } from './lib/sl'\nexport const list = (c: string) => contactApi.admin.list({ collectionId: c })\n",
    }
    const { work, report } = await run(files)
    assert.deepEqual(byHand(work).sort(), [['src/b.ts', 2, 'contact.admin.list'], ['src/lib/sl.ts', 2, 'contact']])
    assert.match(work.find((w) => w.kind === 'by-hand' && w.file === 'src/b.ts').note, /`contact` is `contacts` in SDK 3, and `contactApi` still stands for the old one/)
    assert.match(report, /\| 2 \| \*\*Calls to replace and options that went\*\* \(`replace`\) \| 2 \|/)
    assert.equal((await again()).left.replace, 2)
    // Renamed by hand where it is imported: the call is SDK 3's, and is read as the list it is.
    write('src/lib/sl.ts', "import { contacts as c } from '@proveanything/smartlinks'\nexport const contactApi = c\n")
    const mended = await again()
    assert.equal(mended.left.replace, 0)
    assert.deepEqual(mended.work.filter((w) => w.kind === 'list').map((w) => [w.file, w.name]), [['src/b.ts', 'contacts.admin.list']])
  })

  test('a group re-exported from the SDK is renamed in the re-export; one SDK 3 still has is left alone', async () => {
    const files = {
      'src/lib/sl.ts': "export { contact, product as oldProduct, contacts as people, tags } from '@proveanything/smartlinks'\n",
      'src/b.ts': [
        "import { contact, oldProduct, people, tags } from './lib/sl'",
        'export const list = (c: string) => contact.list(c, { limit: 10 })',
        'export const one = (c: string, id: string) => oldProduct.get(c, id)',
        'export const dups = (c: string) => people.admin.listDuplicates({ collectionId: c })',
        'export const t = (c: string) => tags.admin.list({ collectionId: c, limit: 5 })',
        '',
      ].join('\n'),
    }
    const { work } = await run(files)
    assert.equal(read('src/lib/sl.ts'), "export { contacts as contact, products as oldProduct, contacts as people, tags } from '@proveanything/smartlinks'\n")
    assert.equal(read('src/b.ts'), [
      "import { contact, oldProduct, people, tags } from './lib/sl'",
      'export const list = (c: string) => contact.admin.list({ collectionId: c, limit: 10 })',
      'export const one = (c: string, id: string) => oldProduct.get(id, { collectionId: c })',
      'export const dups = (c: string) => people.admin.listDuplicates({ collectionId: c })',
      'export const t = (c: string) => tags.admin.list({ collectionId: c, limit: 5 })',
      '',
    ].join('\n'))
    assert.deepEqual(byHand(work), [])
    // The run after: `contacts` and `tags` are SDK 3's own groups, so re-exporting them is nothing to change,
    // though calls inside each of them were renamed.
    const second = await again()
    assert.deepEqual(second.result.changed, [])
    assert.deepEqual(byHand(second.work), [])
    assert.equal(second.left.replace, 0)
  })

  test('a person added to a company: the old shape is listed, and the call written the new way is not', async () => {
    // The person's id was a key of the object and comes first now. Only a person can move it, and once it is
    // moved the call is left alone, with no mark needed.
    const { work } = await run({ 'src/c.ts': [
      "import { companies } from '@proveanything/smartlinks'",
      "export const old = (c: string, co: string, id: string) => companies.contacts.admin.add(c, co, { contactId: id, role: 'Buyer' })",
      "export const now = (c: string, co: string, id: string) => companies.contacts.admin.add(id, { collectionId: c, companyId: co, role: 'Buyer' })",
      'export const built = (id: string, link: any) => companies.contacts.admin.add(id, link)',
      'export const spread = (c: string, co: string, id: string, link: { role?: string }) => companies.contacts.admin.add(id, { ...link, collectionId: c, companyId: co })',
      '',
    ].join('\n') }, { write: false })
    assert.deepEqual(byHand(work), [['src/c.ts', 2, 'companies.contacts.admin.add'], ['src/c.ts', 4, 'companies.contacts.admin.add']])
  })

  test('calls made through a helper that hands back part of the SDK as `any` are moved, and said to be hidden', async () => {
    const helper = [
      "import * as SL from '@proveanything/smartlinks'",
      'const getApi = () => {',
      '  const sl = SL as any',
      '  if (sl.interactions) return sl.interactions',
      "  throw new Error('not there')",
      '}',
      'export async function vote(c: string, body: object) {',
      '  const api = getApi()',
      '  return api.submitPublicEvent(c, { ...body, interactionId: \'i1\' })',
      '}',
      'export const counts = (c: string) => getApi().publicCountsByOutcome(c, { appId: \'a\', interactionId: \'i1\' })',
      '',
    ].join('\n')
    const moved = await run({ 'src/vote.ts': helper })
    assert.match(read('src/vote.ts'), /api\.submitPublicEvent\(\{ [^)]*collectionId: c/)
    assert.match(read('src/vote.ts'), /getApi\(\)\.countsByOutcome\(\{ collectionId: c, body: \{/)
    assert.deepEqual(moved.work.filter((w) => w.kind === 'untyped').map((w) => w.name), ['interactions.submitPublicEvent', 'interactions.countsByOutcome'])
    assert.match(moved.report, /through `api`, set with a cast to `any` at src\/vote\.ts:2/)
  })

  test('the SDK cast away and handed to code the script does not follow is reported where it is handed on', async () => {
    const { work } = await run({ 'src/on.tsx': [
      "import * as SL from '@proveanything/smartlinks'",
      'declare function start(sdk: unknown): void',
      'start(SL as any)',
      'export const kit = { sdk: SL as any }',
      'export const pick = (a: boolean) => { const sl = SL as any; return a ? sl.products : sl.proofs }',
      'export const Shell = (P: any) => <P SL={SL as unknown as { products: object }} />',
      '// sl-upgrade: ok the shell takes either SDK',
      'start(SL as any)',
      'start(SL)',
      'if ((SL as any).products) start(1)',
      '',
    ].join('\n') }, { write: false })
    assert.deepEqual(work.filter((w) => w.kind === 'untyped').map((w) => [w.line, w.name]), [[3, 'the SDK'], [4, 'the SDK'], [5, 'products'], [5, 'proofs'], [6, 'the SDK']])
  })

  test('calls through a name set with a cast to `any` are hidden from the type-check, and the report says where the cast is', async () => {
    const hidden = await run({
      'src/lib/sl.ts': "import * as SL from '@proveanything/smartlinks'\nexport const loyaltyApi = (SL as any).loyalty\n",
      'src/a.ts': [
        "import * as SL from '@proveanything/smartlinks'",
        "import { loyaltyApi } from './lib/sl'",
        'const contactApi = (SL as any).contacts',
        'const { segments } = SL as any',
        'export const dups = (c: string) => contactApi.admin.listDuplicates({ collectionId: c })',
        'export const get = (c: string, id: string) => contactApi.admin.get(id, { collectionId: c })',
        'export const segs = (c: string) => segments.admin.list({ collectionId: c, limit: 20 })',
        'export const schemes = (c: string) => loyaltyApi.admin.list({ collectionId: c, limit: 20 })',
        '// sl-upgrade: ok checked by hand',
        'export const seen = (c: string, id: string) => contactApi.admin.get(id, { collectionId: c })',
        '',
      ].join('\n'),
    }, { write: false })
    assert.deepEqual(hidden.work.filter((w) => w.kind === 'untyped').map((w) => [w.line, w.name]), [[5, 'contacts.admin.listDuplicates'], [6, 'contacts.admin.get'], [7, 'segments.admin.list'], [8, 'loyalty.admin.list']])
    assert.deepEqual(hidden.work.filter((w) => w.kind === 'list').map((w) => [w.line, w.untyped]), [[5, true], [7, true], [8, true]])
    // One line per name, not one per call: the cast is what to change.
    assert.match(hidden.report, /2 calls go through `contactApi`, set with a cast to `any` at src\/a\.ts:3/)
    assert.match(hidden.report, /1 call goes through `loyaltyApi`, set with a cast to `any` at src\/lib\/sl\.ts:2/)
    const { passesOf } = await load
    const left = (r: any) => Object.fromEntries(passesOf(r).map((p: any) => [p.id, p.left.length]))
    assert.equal(left(hidden.result).untyped, 4)
    assert.equal(left(hidden.result).lists, 3)

    // The casts taken away: the type-check sees every call, and nothing is left here.
    const typed = await run({
      'src/lib/sl.ts': "import * as SL from '@proveanything/smartlinks'\nexport const loyaltyApi = SL.loyalty\n",
      'src/a.ts': [
        "import * as SL from '@proveanything/smartlinks'",
        "import { loyaltyApi } from './lib/sl'",
        'const contactApi = SL.contacts',
        'const { segments } = SL',
        'export const dups = (c: string) => contactApi.admin.listDuplicates({ collectionId: c })',
        'export const segs = (c: string) => segments.admin.list({ collectionId: c, limit: 20 })',
        'export const schemes = (c: string) => loyaltyApi.admin.list({ collectionId: c, limit: 20 })',
        '',
      ].join('\n'),
    }, { write: false })
    assert.equal(left(typed.result).untyped, 0)
    assert.equal(left(typed.result).lists, 0)
  })

  test('every group the table renames whole is gone from SDK 3 under its old name, and there under its new one', async () => {
    // The script renames `SL.<old>` wherever it finds it, so the table must be right about which groups went.
    const { loadTable, indexTable } = await load
    const index = fs.readFileSync(path.resolve(__dirname, '../src/api/index.ts'), 'utf8')
    const exported = new Set<string>()
    for (const m of index.matchAll(/export \{([^}]+)\}/g)) for (const part of m[1].split(',')) { const name = part.trim().split(/\s+as\s+/).pop()!.trim(); if (name) exported.add(name) }
    for (const m of index.matchAll(/export \* as (\w+)/g)) exported.add(m[1])
    const moved: Map<string, string> = indexTable(loadTable('3')).groups
    assert.ok(moved.size >= 15, `only ${moved.size} groups`)
    assert.equal(moved.get('contact'), 'contacts')
    assert.equal(moved.get('wallet'), 'walletPasses')
    const wrong: string[] = []
    for (const [from, to] of moved) { if (exported.has(from)) wrong.push(`${from} is still exported`); if (!exported.has(to)) wrong.push(`${to} is not exported`) }
    assert.deepEqual(wrong, [])
  })
})
