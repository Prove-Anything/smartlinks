#!/usr/bin/env node
// =============================================================================
// types — are the SDK's exported types written once, used, and is each admin answer an extension of the
// public one? (docs/conventions.md, "Types"; the plan is prove's docs/design/sdk3-answer-types.md)
//
// Works like scripts/conventions.mjs: what breaks a rule is compared with the known exceptions in
// test/fixtures/types-exceptions.json, each "allowed" (with its reason) or "to-fix" (the backlog).
// `npm test` fails on anything new that breaks a rule, and on a listed fault that is fixed but still listed.
//
//   node scripts/types.mjs             the report, by family; exit 1 on drift
//   node scripts/types.mjs --refresh   rewrite the list: new breaches added as to-fix, fixed ones dropped
// =============================================================================
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { readSurface, reach } from './lib/surface.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const EXCEPTIONS = join(ROOT, 'test', 'fixtures', 'types-exceptions.json')

export const RULES = {
  'alias': { family: 'one name per thing', says: 'A type that is only another type under a second name (`type ProductResponse = Product`): use the one name.' },
  'empty-extends': { family: 'one name per thing', says: 'An interface that extends one type and adds nothing: it is that type under a second name.' },
  'same-shape': { family: 'one name per thing', says: 'Two exported types with the same fields: keep one, or derive one from the other.' },
  'unused': { family: 'used', says: 'An exported type no function takes or returns, directly or through another type. Remove it, or list why callers need it.' },
  'admin-same-type': { family: 'admin extends public', says: 'A function and its `.admin` twin answer with the same type, though admin gets more: the admin one answers `AdminX extends X`.' },
  'admin-not-extension': { family: 'admin extends public', says: 'The `.admin` twin answers a type that is not an extension of the public answer.' },
  'admin-adds-nothing': { family: 'admin extends public', says: 'An `Admin…` type that adds no field to what it extends.' },
  'old-ending': { family: 'names', says: 'A name that ends in Request, Body, Params, Query, Payload or Response. What a call takes is `…Input` (what you write) or `…Options` (filters, paging, how to do it); what it answers is `…Result`.' },
  'verb-first': { family: 'names', says: 'A create, update, delete, list, get, search or upsert type that starts with the verb (`CreateOrderInput`): the thing comes first (`OrderInput`, `OrderUpdateInput`, `OrderListOptions`).' },
  'acronym': { family: 'names', says: 'An acronym written in capitals (`AIModel`): write it as a word (`AiModel`).' },
}

/** What breaks a rule: [{ rule, name, detail }]. */
export function breachesOf(surface) {
  const { functions, types, checker, ts } = surface
  const out = []
  // Names.
  for (const t of types.values()) {
    if (/(Request|Body|Params|Query|Payload|Response)$/.test(t.name)) out.push({ rule: 'old-ending', name: t.name, detail: t.file })
    if (/^(Create|Update|Delete|List|Get|Search|Upsert)[A-Z]\w*(Input|Options|Result)$/.test(t.name) && !/^List(Options|Result)$/.test(t.name)) out.push({ rule: 'verb-first', name: t.name, detail: t.file })
    if (/^(AI|TTS)[A-Z]/.test(t.name)) out.push({ rule: 'acronym', name: t.name, detail: t.file })
  }
  // One name per thing.
  for (const t of types.values()) {
    for (const d of t.decls) {
      if (ts.isTypeAliasDeclaration(d) && !d.typeParameters && ts.isTypeReferenceNode(d.type) && !d.type.typeArguments && types.has(d.type.typeName.getText())) {
        out.push({ rule: 'alias', name: t.name, detail: `= ${d.type.typeName.getText()}` })
      }
      if (ts.isInterfaceDeclaration(d) && !d.members.length && !d.typeParameters && t.decls.length === 1) {
        const hs = (d.heritageClauses || []).flatMap((h) => h.types)
        if (hs.length === 1 && !hs[0].typeArguments) out.push({ rule: 'empty-extends', name: t.name, detail: `extends ${hs[0].expression.getText()}` })
      }
    }
  }
  // Copies: types with the same fields, leaving out what is already flagged as a second name above.
  const named = new Set(out.map((b) => b.name))
  const shapes = new Map()
  for (const t of types.values()) {
    const d = t.decls[0]
    if (!d || d.typeParameters || named.has(t.name)) continue
    const type = checker.getDeclaredTypeOfSymbol(t.symbol)
    if (!(type.flags & ts.TypeFlags.Object) || type.getCallSignatures().length) continue
    const props = type.getProperties()
    if (props.length < 2) continue
    const key = props.map((p) => `${p.getName()}${p.flags & ts.SymbolFlags.Optional ? '?' : ''}:${checker.typeToString(checker.getTypeOfSymbolAtLocation(p, d))}`).sort().join(';')
    shapes.set(key, [...(shapes.get(key) || []), t.name])
  }
  for (const names of shapes.values()) if (names.length > 1) {
    // Keep the plainest name (the shortest), and list the others as its copies.
    const [keep, ...rest] = names.sort((a, b) => a.length - b.length || (a < b ? -1 : 1))
    for (const n of rest) out.push({ rule: 'same-shape', name: n, detail: `same fields as ${keep}` })
  }
  // Used.
  const used = reach(types, [...functions.flatMap((f) => [...f.refs]), ...surface.valueRefs])
  for (const t of types.values()) if (!used.has(t.name)) out.push({ rule: 'unused', name: t.name, detail: t.file })
  // Admin extends public.
  const byPath = new Map(functions.map((f) => [f.path, f]))
  const answer = (f) => {
    const t = f.returns && (checker.getAwaitedType ? checker.getAwaitedType(f.returns) : f.returns)
    return t || null
  }
  // A caller's own type (`getConfig<T>`): TypeScript can't compare `T` with `Public<T>` until `T` is known, so
  // those are checked by the type tests instead.
  const generic = (t, depth = 0) => depth < 6 && !!t && (!!(t.flags & ts.TypeFlags.Instantiable) ||
    [...(t.aliasTypeArguments || []), ...(t.types || []), ...((t.flags & ts.TypeFlags.Object) && t.objectFlags & ts.ObjectFlags.Reference ? checker.getTypeArguments(t) : [])].some((x) => generic(x, depth + 1)))
  for (const f of functions) {
    const m = /^(.*)\.admin\.(\w+)$/.exec(f.path)
    const pub = m && byPath.get(`${m[1]}.${m[2]}`)
    if (!pub) continue
    const a = answer(f), p = answer(pub)
    if (!a || !p) continue
    const as = checker.typeToString(a), ps = checker.typeToString(p)
    if (as === ps) {
      if (!/^(void|any|unknown|Deleted|T)$/.test(as)) out.push({ rule: 'admin-same-type', name: f.path, detail: `both ${as}` })
    } else if (!generic(a) && !generic(p) && checker.isTypeAssignableTo && !checker.isTypeAssignableTo(a, p)) {
      out.push({ rule: 'admin-not-extension', name: f.path, detail: `${as} is not a ${ps}` })
    }
  }
  for (const t of types.values()) {
    const d = t.decls[0]
    // An admin type may add only what a second base brings (`AdminAppRecord extends AppRecord, AdminAppObject {}`).
    const bases = d && ts.isInterfaceDeclaration(d) ? (d.heritageClauses || []).flatMap((h) => h.types).length : 0
    if (/^Admin[A-Z]/.test(t.name) && d && ts.isInterfaceDeclaration(d) && !d.members.length && bases < 2) out.push({ rule: 'admin-adds-nothing', name: t.name, detail: t.file })
  }
  return out
}

const key = (x) => `${x.rule} ${x.name}`
export function readExceptions(file = EXCEPTIONS) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).entries : []
}
export function compare(breaches, exceptions) {
  const listed = new Set(exceptions.map(key)), found = new Set(breaches.map(key))
  return { fresh: breaches.filter((b) => !listed.has(key(b))), stale: exceptions.filter((e) => !found.has(key(e))) }
}
function refresh(breaches, exceptions, file = EXCEPTIONS) {
  const kept = new Map(exceptions.map((e) => [key(e), e]))
  const entries = [...new Map(breaches.map((b) => {
    const was = kept.get(key(b))
    return [key(b), { rule: b.rule, name: b.name, status: was ? was.status : 'to-fix', reason: was ? was.reason : 'Not decided yet.' }]
  })).values()].sort((a, b) => (key(a) < key(b) ? -1 : 1))
  writeFileSync(file, JSON.stringify({
    about: 'Exceptions to the type rules (docs/conventions.md, "Types"), checked by scripts/types.mjs. "allowed": right as it is, for the reason given. "to-fix": a known fault, the backlog.',
    entries,
  }, null, 1) + '\n')
  return entries
}

function report(breaches, exceptions, surface) {
  const { fresh, stale } = compare(breaches, exceptions)
  const toFix = exceptions.filter((e) => e.status === 'to-fix'), allowed = exceptions.filter((e) => e.status === 'allowed')
  console.log(`${surface.types.size} exported types, ${surface.functions.length} functions. ${breaches.length} places break a rule: ${allowed.length} allowed, ${toFix.length} to fix, ${fresh.length} not on the list.\n`)
  for (const family of [...new Set(Object.values(RULES).map((r) => r.family))]) {
    const rules = Object.entries(RULES).filter(([, r]) => r.family === family).map(([id]) => id)
    const items = toFix.filter((e) => rules.includes(e.rule))
    console.log(`## ${family}: ${items.length} to fix`)
    for (const id of rules) {
      const these = items.filter((e) => e.rule === id)
      if (these.length) console.log(`- ${id} (${these.length}): ${these.slice(0, 40).map((e) => e.name).join(', ')}${these.length > 40 ? ', …' : ''}`)
    }
    console.log('')
  }
  if (fresh.length) { console.log('Not on the list (fix it, or add it with a reason):'); for (const b of fresh) console.log(`- ${b.rule}: ${b.name} (${b.detail})`) }
  if (stale.length) { console.log('On the list but fixed (take it off: `npm run types -- --refresh`):'); for (const e of stale) console.log(`- ${e.rule}: ${e.name}`) }
  return fresh.length || stale.length ? 1 : 0
}

async function main() {
  const ts = createRequire(import.meta.url)('typescript')
  const surface = readSurface(ts)
  const breaches = breachesOf(surface)
  const exceptions = readExceptions()
  if (process.argv.includes('--refresh')) { console.log(`Wrote ${refresh(breaches, exceptions).length} entries to test/fixtures/types-exceptions.json.`); return 0 }
  return report(breaches, exceptions, surface)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code), (e) => { console.error(e); process.exit(1) })
}
