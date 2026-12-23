import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as ts from 'typescript'

// The SDK's exported types are written once, used, and each admin answer extends the public one
// (scripts/types.mjs, rules in docs/conventions.md "Types"). Known faults are listed in
// test/fixtures/types-exceptions.json; new ones fail here, and so does a listed fault that is fixed.
// The agent reference in docs/reference/ (scripts/sdk-index.mjs) is current and under its size limits.

// The runner transpiles tests to CJS, which would turn import() into require(): keep it a real import.
const importESM = new Function('u', 'return import(u)') as (u: string) => Promise<any>
const script = (p: string) => importESM(pathToFileURL(path.resolve(__dirname, '..', p)).href)
const types = script('scripts/types.mjs')
const surfaceLib = script('scripts/lib/surface.mjs')
const index = script('scripts/sdk-index.mjs')

let real: any
const surface = async () => (real ??= (await surfaceLib).readSurface(ts))

/** A small SDK in a temp folder (its files under src/, as the reader expects). */
function miniSdk(source: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-types-'))
  fs.mkdirSync(path.join(dir, 'src'))
  fs.writeFileSync(path.join(dir, 'src', 'index.ts'), source)
  return path.join(dir, 'src', 'index.ts')
}

describe('the SDK types keep to their rules', () => {
  test('nothing breaks a rule that is not on the list, and nothing on the list is fixed already', async () => {
    const { breachesOf, readExceptions, compare } = await types
    const { fresh, stale } = compare(breachesOf(await surface()), readExceptions())
    const say = (x: any) => `${x.rule}: ${x.name}${x.detail ? ` (${x.detail})` : ''}`
    assert.deepEqual(fresh.map(say), [], 'These break a type rule. Fix them, or add them to test/fixtures/types-exceptions.json with a reason (npm run types -- --refresh adds them as to-fix).')
    assert.deepEqual(stale.map(say), [], 'These keep to the rules now. Take them off the list: npm run types -- --refresh')
  })

  test('every exception names a rule, says whether it is allowed or to fix, and why', async () => {
    const { readExceptions, RULES } = await types
    for (const e of readExceptions()) {
      assert.ok(e.rule in RULES, `${e.name}: no rule called ${e.rule}`)
      assert.ok(e.status === 'allowed' || e.status === 'to-fix', `${e.name}: status ${e.status}`)
      if (e.status === 'allowed') assert.notEqual(e.reason, 'Not decided yet.', `${e.name}: allowed needs its reason`)
    }
  })

  test('each rule catches what it says, and admin extending public passes', async () => {
    const { readSurface } = await surfaceLib
    const { breachesOf } = await types
    const entry = miniSdk(`
      export interface Product { id: string; name: string }
      export interface AdminProduct extends Product { admin?: { notes: string } }
      export type ProductResponse = Product
      export interface ProductCopy { id: string; name: string }
      export interface Wrapper extends Product {}
      export interface Lonely { x: number; y: number }
      export interface Order { id: string; total: number }
      export interface AdminOrder extends Order {}
      export interface Till { id: string; open: boolean }
      export interface Other { id: string; when: string }
      export interface CreateOrderInput { note: string; count: number }
      export interface AIThing { model: string; tokens: number }
      export namespace products {
        export async function get(id: string): Promise<Product> { return null as any }
        export async function copy(id: string): Promise<ProductCopy> { return null as any }
        export async function wrap(id: string): Promise<Wrapper> { return null as any }
        export async function old(id: string): Promise<ProductResponse> { return null as any }
        export async function make(input: CreateOrderInput): Promise<AIThing> { return null as any }
        export namespace admin {
          export async function get(id: string): Promise<AdminProduct> { return null as any }
        }
      }
      export namespace orders {
        export async function get(id: string): Promise<Order> { return null as any }
        export namespace admin {
          export async function get(id: string): Promise<Order> { return null as any }
          export async function list(): Promise<AdminOrder[]> { return null as any }
        }
      }
      export namespace tills {
        export async function get(id: string): Promise<Till> { return null as any }
        export namespace admin { export async function get(id: string): Promise<Other> { return null as any } }
      }
    `)
    const found = breachesOf(readSurface(ts, entry)).map((b: any) => `${b.rule} ${b.name}`).sort()
    assert.deepEqual(found, [
      'acronym AIThing',
      'admin-adds-nothing AdminOrder',
      'admin-not-extension tills.admin.get',
      'admin-same-type orders.admin.get',
      'alias ProductResponse',
      'empty-extends AdminOrder',
      'empty-extends Wrapper',
      'old-ending ProductResponse',
      'same-shape ProductCopy',
      'unused Lonely',
      'verb-first CreateOrderInput',
    ])
  })
})

describe('public and admin answers', () => {
  // Compiles a small app against the SDK source and checks what TypeScript says about it.
  const diagnose = (code: string) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-answers-'))
    const file = path.join(dir, 'app.ts')
    const sdk = path.resolve(__dirname, '../src/index').replace(/\\/g, '/')
    fs.writeFileSync(file, code.replace('SDK', sdk))
    const program = ts.createProgram([file], { noEmit: true, strict: true, skipLibCheck: true, target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.NodeJs, esModuleInterop: true })
    return ts.getPreEmitDiagnostics(program).filter((d) => d.file && d.file.fileName.replace(/\\/g, '/') === file.replace(/\\/g, '/'))
      .map((d) => `line ${d.file!.getLineAndCharacterOfPosition(d.start!).line + 1}`)
  }

  test('an admin-only field reads on an admin answer, not on a public one, and through adminIf only after a check', () => {
    const lines = diagnose([
      "import { products, collections, app, appConfiguration } from 'SDK'",
      'declare const isAdmin: boolean',
      'async function screen() {',
      "  const pub = await products.get('p', { collectionId: 'c' })",
      '  pub.admin',                                                                    // line 5: no
      "  const adm = await products.admin.get('p', { collectionId: 'c' })",
      '  adm.admin',
      "  const either = await products.adminIf(isAdmin).get('p', { collectionId: 'c' })",
      '  either.admin',                                                                 // line 9: no
      "  if ('admin' in either) either.admin",
      "  const r = await app.records.adminIf(isAdmin).get('r', { collectionId: 'c', appId: 'a' })",
      '  r.orgId',                                                                      // line 12: no
      "  const cfg = await appConfiguration.getConfig<{ title: string; admin: { key: string } }>({ collectionId: 'c', appId: 'a' })",
      '  cfg.title',
      '  cfg.admin',                                                                    // line 15: no
      "  const col = await collections.get('c')",
      '  col.roles?.x',
      '}',
    ].join('\n'))
    assert.deepEqual(lines, ['line 5', 'line 9', 'line 12', 'line 15'])
  })
})

describe('the agent reference (docs/reference)', () => {
  test('is current with the source', async () => {
    const { buildPages, stalePages } = await index
    assert.deepEqual(stalePages(buildPages(await surface())), [], 'docs/reference is out of date: run npm run docs:reference')
  })

  test('every function, namespace and group has a description', async () => {
    const { undescribed } = await index
    assert.deepEqual(undescribed(await surface()), [], 'Add a one-line comment above each: what it does, and who may call it.')
  })

  test('every type a function signature names is exported', async () => {
    const { unexportedTypes } = await index
    assert.deepEqual(unexportedTypes(await surface()), [], 'Export each from src/index.ts: a caller needs to import it, and the reference needs to show it.')
  })

  test('docs/query-fields.md names query functions that exist', async () => {
    const { QUERY_FUNCTIONS } = await script('scripts/query-fields.mjs')
    const paths = new Set((await surface()).functions.map((f: any) => f.path))
    assert.deepEqual(Object.values(QUERY_FUNCTIONS).filter((fn: any) => !paths.has(fn)), [])
    const page = fs.readFileSync(path.resolve(__dirname, '..', 'docs', 'query-fields.md'), 'utf8').replace(/\r\n?/g, '\n')
    for (const fn of Object.values(QUERY_FUNCTIONS) as string[]) assert.ok(page.includes(`## ${fn}\n`), `${fn} has no section in docs/query-fields.md`)
  })

  test('the index and every page stay under their size limits', async () => {
    const { buildPages, overLimit } = await index
    const over = overLimit(buildPages(await surface())).map((o: any) => `${o.page}: ${o.bytes} bytes, limit ${o.limit}`)
    assert.deepEqual(over, [], 'Split the page, or shorten what it carries: an agent has to be able to read each one whole.')
  })

  test('lists every namespace, and writes each type on exactly one page', async () => {
    const { buildPages } = await index
    const s = await surface()
    const pages = buildPages(s)
    const top = new Set(s.functions.map((f: any) => f.path.split('.')[0]))
    for (const ns of top) {
      assert.ok(pages[`${ns}.md`], `no page for ${ns}`)
      assert.ok(pages['index.md'].includes(`[${ns}](${ns}.md)`), `${ns} is not in the index`)
    }
    const written = new Map<string, string[]>()
    for (const [page, text] of Object.entries(pages) as Array<[string, string]>) {
      for (const m of text.matchAll(/^### (\w+)\n(?:[^\n]*\n)?\n```ts/gm)) written.set(m[1], [...(written.get(m[1]) || []), page])
    }
    const twice = [...written].filter(([, p]) => p.length > 1).map(([t, p]) => `${t}: ${p.join(', ')}`)
    assert.deepEqual(twice, [])
  })
})
