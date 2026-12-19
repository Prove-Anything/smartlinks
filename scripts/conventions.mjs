#!/usr/bin/env node
// =============================================================================
// conventions — does every function the SDK exports keep to docs/conventions.md?
//
// Reads the SDK's own source (src/index.ts, through TypeScript), applies each rule in RULES to every
// exported function and namespace, and compares what breaks a rule with the list of known exceptions in
// test/fixtures/conventions-exceptions.json. Each exception is either
//
//   allowed  a reason it is right as it is (a service is named in the singular: `auth`, `i18n`), or
//   to-fix   a known fault, waiting for its family's decision (see the report's families).
//
// `npm test` fails when something breaks a rule and is not on the list (new work that drifts), and when
// something on the list no longer breaks it (fixed: take it off, so the list stays the true backlog).
//
//   node scripts/conventions.mjs             the report: what is left to fix, by family; exit 1 on drift
//   node scripts/conventions.mjs --refresh   rewrite the list: new breaches added as to-fix, fixed ones
//                                            dropped, every reason kept
// =============================================================================
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(here, '..')
const ENTRY = join(ROOT, 'src', 'index.ts')
export const EXCEPTIONS = join(ROOT, 'test', 'fixtures', 'conventions-exceptions.json')

/** The rules, each with its family: the decision it waits on when it is broken (docs/conventions.md). */
export const RULES = {
  'plural-namespace': { family: 'names', says: 'A namespace of things that are stored is plural (`contacts`, `orders`); a service is singular (`auth`, `i18n`).' },
  'standard-verb': { family: 'verbs', says: 'Reads are `get`, `list`, `query`, `search` or `resolve`; writes `create`, `update`, `upsert`, `set`, `remove`. Not `fetch`, `find`, `lookup`, `load`, `retrieve`, `save`, `put`, `post` or `patch`.' },
  'get-returns-one': { family: 'verbs', says: '`get` returns one thing. Many things come from `list`, `query` or `search`.' },
  'query-is-standard': { family: 'verbs', says: '`query` is the standard query (`where`, `orderBy`, `groupBy`, …), with `queryFields` beside it. Nothing else has `query` in its name: free text and a resource\'s own filters are `search`, a filtered list is `list…`.' },
  'one-positional': { family: 'arguments', says: 'At most one positional argument, first: the id of the thing the call is about. Everything else is named, in one object.' },
  'no-parent-positional': { family: 'arguments', says: 'A call about no one stored thing (list, create, query, search, resolve, upsert) takes no positional id: `collectionId` and the other parents are named.' },
  'collection-is-a-parent': { family: 'arguments', says: 'Outside `collections`, `collectionId` is never positional: there the collection is where the thing lives, not the thing, so it is named like the other parents.' },
  'one-object': { family: 'arguments', says: 'One object for everything named: parent ids, the fields to write and the read options together, not a body and an options object.' },
  'own-id-first': { family: 'arguments', says: 'The id of the thing the call is about comes first, on its own, never as a key of the object (`assets.get(assetId, { collectionId })`).' },
  'flat-object': { family: 'arguments', says: 'The parents\' ids sit flat in the one object (`collectionId`, `productId`), never inside a nested one (`scope: { collectionId }`).' },
  'admin-switch': { family: 'admin', says: 'A namespace whose `.admin` shares functions with its public ones has `adminIf(isAdmin)`, and no other namespace has it.' },
  'no-admin-flag': { family: 'admin', says: 'No `admin` flag, option or name suffix: a call that needs an admin is in `<namespace>.admin`.' },
  'no-public-name': { family: 'admin', says: 'No `public…` function and no `public` namespace: the plain call is the one anyone may make, and `.admin` holds the rest.' },
}

/** Verbs that say the same as a standard one, so they may not lead a function's name. */
const SYNONYMS = new Set(['fetch', 'find', 'lookup', 'load', 'retrieve', 'save', 'put', 'post', 'patch'])
const ID = /^(id|ids|ref|idOrRef)$|Ids?$|IdOrRef$/
/** Verbs whose call is about no one stored thing, so it has no own id to take positionally. */
const NO_OWN = new Set(['list', 'create', 'query', 'search', 'resolve', 'upsert', 'count'])

/** Every exported function, with its parameters and what it returns: [{ path, ns, fn, params, returnsMany }]. */
export function readFunctions(ts, entryFile = ENTRY) {
  const program = ts.createProgram([entryFile], {
    noEmit: true, skipLibCheck: true, target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.NodeJs, esModuleInterop: true,
  })
  const checker = program.getTypeChecker()
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(entryFile))
  if (!moduleSymbol) throw new Error(`${entryFile} exports nothing`)
  const many = (type) => {
    let t = type
    const awaited = checker.getAwaitedType ? checker.getAwaitedType(t) : null
    if (awaited) t = awaited
    if (t.isUnion && t.isUnion()) return t.types.some((u) => many(u))
    if (checker.isArrayType ? checker.isArrayType(t) : (t.getSymbol && t.getSymbol()?.getName() === 'Array')) return true
    return !!(t.getProperty && t.getProperty('items') && t.getProperty('nextCursor'))
  }
  const out = [], seen = new Set()
  const walk = (symbol, prefix, depth) => {
    if (depth > 6) return
    for (let s of checker.getExportsOfModule(symbol)) {
      const name = s.getName()
      if (s.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s)
      const full = prefix ? `${prefix}.${name}` : name
      if ((s.flags & ts.SymbolFlags.Function) && prefix) {
        record(s, full, prefix, name)
      } else if (objectOf(s) && !seen.has(full)) {
        // A namespace put together as an object (`export const ai = { sessions: { create: x.create } }`).
        seen.add(full)
        walkObject(objectOf(s), full, depth + 1)
      } else if ((s.flags & (ts.SymbolFlags.ValueModule | ts.SymbolFlags.NamespaceModule)) && !seen.has(full)) {
        seen.add(full)
        walk(s, full, depth + 1)
      }
    }
  }
  const objectOf = (s) => {
    if (!(s.flags & ts.SymbolFlags.Variable)) return null
    const v = (s.declarations || []).find((d) => ts.isVariableDeclaration(d) && d.initializer && ts.isObjectLiteralExpression(d.initializer) && !d.getSourceFile().isDeclarationFile)
    return v ? v.initializer : null
  }
  function walkObject(obj, prefix, depth) {
    if (depth > 8) return
    for (const pr of obj.properties) {
      if (!pr.name || !(ts.isPropertyAssignment(pr) || ts.isShorthandPropertyAssignment(pr))) continue
      const name = pr.name.getText().replace(/^['"]|['"]$/g, '')
      const full = `${prefix}.${name}`
      const init = ts.isPropertyAssignment(pr) ? pr.initializer : pr.name
      if (ts.isObjectLiteralExpression(init)) { walkObject(init, full, depth + 1); continue }
      let sym = ts.isShorthandPropertyAssignment(pr) ? checker.getShorthandAssignmentValueSymbol(pr) : checker.getSymbolAtLocation(ts.isPropertyAccessExpression(init) ? init.name : init)
      if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym)
      if (!sym) continue
      if (sym.flags & ts.SymbolFlags.Function) record(sym, full, prefix, name)
      else if ((sym.flags & (ts.SymbolFlags.ValueModule | ts.SymbolFlags.NamespaceModule)) && !seen.has(full)) { seen.add(full); walk(sym, full, depth + 1) }
    }
  }
  function record(s, full, prefix, name) {
      {
        // The implementation: with overloads it is the last declaration, the one that has a body.
        const ds = (s.declarations || []).filter((x) => ts.isFunctionDeclaration(x))
        const d = ds.find((x) => x.body) || ds[0]
        if (!d) return
        const params = d.parameters.map((p) => {
          const type = checker.getTypeAtLocation(p)
          const list = type.getProperties ? type.getProperties() : []
          const props = new Set(list.map((x) => x.getName()))
          // Which of them are a plain true/false (an `admin` flag, as against an `admin` block of data).
          const flags = new Set(list.filter((x) => /^(boolean|true|false)( \| undefined)?$/.test(checker.typeToString(checker.getTypeOfSymbolAtLocation(x, p)))).map((x) => x.getName()))
          // An object, or a choice of objects (`{ collectionId } & ({ userId } | { email })` comes out as a union).
          const isObj = (t) => !!(t.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)) && !checker.isArrayType?.(t)
          const members = type.isUnion() ? type.types.filter((t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null))) : [type]
          const object = members.length > 0 && members.every(isObj) && props.size > 0
          // A function to call back (a listener's last argument).
          const callback = props.size === 0 && type.getCallSignatures().length > 0
          // Keys that hold a nested object of nothing but ids (a `scope`): the parents are meant to sit flat. A whole
          // thing handed over (a product, an event) is data, and is not counted.
          const nested = new Set(list.filter((x) => { const t = checker.getTypeOfSymbolAtLocation(x, p); const ms = t.isUnion() ? t.types : [t]; return ms.some((m) => isObj(m) && m.getProperty && m.getProperty('collectionId') && m.getProperties().every((q) => q.getName() === 'type' || ID.test(q.getName()))) }).map((x) => x.getName()))
          return { name: p.name.getText(), optional: !!(p.questionToken || p.initializer), object, props, flags, nested, callback }
        })
        const sig = checker.getSignatureFromDeclaration(d)
        out.push({ path: full, ns: prefix, fn: name, params, returnsMany: sig ? many(checker.getReturnTypeOfSignature(sig)) : false })
      }
  }
  walk(moduleSymbol, '', 0)
  return out.sort((a, b) => (a.path < b.path ? -1 : 1))
}

/** The keys that mark a body as the standard query (docs/standard-query.md). */
const STANDARD_QUERY = ['where', 'groupBy', 'aggregates']

const lastWord = (name) => (name.match(/[A-Z]?[a-z0-9]+$/) || [name])[0].toLowerCase()
const verbOf = (fn) => { const f = fn.replace(/^public(?=[A-Z])/, ''); return ((f[0] || '').toLowerCase() + f.slice(1)).match(/^[a-z]+/)?.[0] ?? '' }

/** The name a namespace's own thing's id has as a key: `assets.admin` → `assetId`, `app.records` → `recordId`. */
const ownIdOf = (ns) => { const seg = ns.split('.').filter((x) => x !== 'admin').pop() || ''; if (!seg.endsWith('s')) return null; return (seg.endsWith('ies') ? seg.slice(0, -3) + 'y' : seg.slice(0, -1)) + 'Id' }

/** What breaks a rule: [{ rule, name, detail }], `name` a function (`ns.fn`) or a namespace (`ns`). */
export function breachesOf(fns) {
  const out = []
  const namespaces = new Set()
  for (const f of fns) {
    const parts = f.ns.split('.')
    for (let i = 1; i <= parts.length; i++) namespaces.add(parts.slice(0, i).join('.'))
  }
  for (const ns of [...namespaces].sort()) {
    const seg = ns.split('.').pop()
    if (seg === 'admin') continue
    if (!lastWord(seg).endsWith('s')) out.push({ rule: 'plural-namespace', name: ns, detail: `\`${seg}\` is singular` })
  }
  // adminIf(isAdmin): the one switch between a namespace's admin functions and its public ones.
  const paths = new Set(fns.map((f) => f.path))
  const nsOf = (f) => f.path.slice(0, f.path.length - f.fn.length - 1)
  const shared = new Set(fns.filter((f) => /\.admin$/.test(nsOf(f)) && paths.has(nsOf(f).slice(0, -6) + '.' + f.fn)).map((f) => nsOf(f).slice(0, -6)))
  for (const ns of shared) if (!paths.has(ns + '.adminIf')) out.push({ rule: 'admin-switch', name: ns, detail: 'has shared admin functions but no `adminIf`' })
  for (const f of fns.filter((f) => f.fn === 'adminIf')) if (!shared.has(nsOf(f))) out.push({ rule: 'admin-switch', name: f.path, detail: 'no admin functions to switch to' })
  for (const ns of [...namespaces].sort()) if (ns.split('.').pop() === 'public') out.push({ rule: 'no-public-name', name: ns, detail: 'a `public` namespace' })
  for (const f of fns) if (/^public[A-Z]/.test(f.fn)) out.push({ rule: 'no-public-name', name: f.path, detail: '`public` in the name' })
  for (const f of fns) {
    if (f.fn === 'adminIf') continue // checked above: it is the switch, not a call
    const verb = verbOf(f.fn)
    if (SYNONYMS.has(verb)) out.push({ rule: 'standard-verb', name: f.path, detail: `leads with \`${verb}\`` })
    if (verb === 'get' && f.returnsMany) out.push({ rule: 'get-returns-one', name: f.path, detail: 'returns many' })
    // `query` means one thing: the standard query. Told by its body (`where` + `groupBy` + `aggregates`).
    const standard = f.params.some((p) => p.object && STANDARD_QUERY.every((k) => p.props.has(k)))
    const bare = f.fn.replace(/^public(?=[A-Z])/, '')
    const named = bare === 'query' || bare === 'Query'
    if (named && !standard) out.push({ rule: 'query-is-standard', name: f.path, detail: 'named `query`, but its body is not the standard query' })
    else if (named && !paths.has(nsOf(f) + '.' + f.fn + 'Fields')) out.push({ rule: 'query-is-standard', name: f.path, detail: 'no `queryFields` beside it' })
    else if (!named && standard) out.push({ rule: 'query-is-standard', name: f.path, detail: 'the standard query under another name' })
    else if (!named && /query/i.test(bare) && !(bare === 'queryFields' && paths.has(nsOf(f) + '.query'))) out.push({ rule: 'query-is-standard', name: f.path, detail: '`query` in its name' })
    // Rule B: at most one positional (first, the thing's own id); everything else in one named object.
    // A listener (`onChange`, `onMine`) ends with the function to call: that one is not counted.
    const listens = verb === 'on' && f.params.length > 0 && f.params[f.params.length - 1].callback
    const counted = listens ? f.params.slice(0, -1) : f.params
    const positional = counted.filter((p) => !p.object)
    const objects = counted.filter((p) => p.object)
    if (positional.length > 1 || (positional.length === 1 && counted[0] !== positional[0])) {
      out.push({ rule: 'one-positional', name: f.path, detail: `positional: ${positional.map((p) => p.name).join(', ')}` })
    } else if (positional.length === 1 && NO_OWN.has(verb) && ID.test(positional[0].name)) {
      out.push({ rule: 'no-parent-positional', name: f.path, detail: `${positional[0].name} on a ${verb}` })
    } else if (positional.length === 1 && positional[0].name === 'collectionId' && !f.path.startsWith('collections.')) {
      out.push({ rule: 'collection-is-a-parent', name: f.path, detail: '`collectionId` first, outside `collections`' })
    }
    // The thing's own id is never a key: `assets.admin.update({ assetId, … })` reads as rule B and is not.
    const thing = ownIdOf(nsOf(f))
    if (!positional.length && !NO_OWN.has(verb) && thing && objects.some((p) => p.props.has(thing))) out.push({ rule: 'own-id-first', name: f.path, detail: `\`${thing}\` is a key of the object` })
    for (const p of objects) for (const k of p.nested || []) out.push({ rule: 'flat-object', name: f.path, detail: `\`${k}\` holds \`collectionId\`` })
    if (objects.length > 1) out.push({ rule: 'one-object', name: f.path, detail: `${objects.map((p) => p.name).join(' + ')}` })
    const flag = f.params.find((p) => p.name === 'admin' || p.name === 'isAdmin' || (p.object && p.flags && p.flags.has('admin')))
    if (flag) out.push({ rule: 'no-admin-flag', name: f.path, detail: flag.name === 'admin' || flag.name === 'isAdmin' ? `\`${flag.name}\` argument` : `\`admin\` in ${flag.name}` })
    else if (/.Admin$/.test(f.fn)) out.push({ rule: 'no-admin-flag', name: f.path, detail: '`Admin` in the name' })
  }
  return out
}

export function readExceptions(file = EXCEPTIONS) {
  if (!existsSync(file)) return []
  return JSON.parse(readFileSync(file, 'utf8')).entries
}

const key = (x) => `${x.rule} ${x.name}`

/** Breaches not on the list (`fresh`), and entries on the list that no longer break their rule (`stale`). */
export function compare(breaches, exceptions) {
  const listed = new Set(exceptions.map(key))
  const found = new Set(breaches.map(key))
  return { fresh: breaches.filter((b) => !listed.has(key(b))), stale: exceptions.filter((e) => !found.has(key(e))) }
}

export function refresh(breaches, exceptions, file = EXCEPTIONS) {
  const kept = new Map(exceptions.map((e) => [key(e), e]))
  const entries = breaches.map((b) => {
    const was = kept.get(key(b))
    return { rule: b.rule, name: b.name, status: was ? was.status : 'to-fix', reason: was ? was.reason : 'Not decided yet.' }
  })
  const unique = [...new Map(entries.map((e) => [key(e), e])).values()].sort((a, b) => (key(a) < key(b) ? -1 : 1))
  const doc = {
    about: 'Exceptions to docs/conventions.md, checked by scripts/conventions.mjs. "allowed": right as it is, for the reason given. "to-fix": a known fault waiting on its family\'s decision. Run `npm run conventions` for the report.',
    entries: unique,
  }
  writeFileSync(file, JSON.stringify(doc, null, 1) + '\n')
  return unique
}

function report(breaches, exceptions) {
  const { fresh, stale } = compare(breaches, exceptions)
  const toFix = exceptions.filter((e) => e.status === 'to-fix')
  const allowed = exceptions.filter((e) => e.status === 'allowed')
  console.log(`${breaches.length} places break a rule: ${allowed.length} allowed, ${toFix.length} to fix, ${fresh.length} not on the list.\n`)
  const families = [...new Set(Object.values(RULES).map((r) => r.family))]
  for (const family of families) {
    const rules = Object.entries(RULES).filter(([, r]) => r.family === family).map(([id]) => id)
    const items = toFix.filter((e) => rules.includes(e.rule))
    console.log(`## ${family}: ${items.length} to fix`)
    for (const id of rules) {
      const these = items.filter((e) => e.rule === id)
      if (these.length) console.log(`- ${id} (${these.length}): ${these.map((e) => e.name).join(', ')}`)
    }
    console.log('')
  }
  if (fresh.length) {
    console.log('Not on the list (new work that breaks a rule: fix it, or add it with a reason):')
    for (const b of fresh) console.log(`- ${b.rule}: ${b.name} (${b.detail})`)
  }
  if (stale.length) {
    console.log('On the list but no longer breaking its rule (take it off: `npm run conventions -- --refresh`):')
    for (const e of stale) console.log(`- ${e.rule}: ${e.name}`)
  }
  return fresh.length || stale.length ? 1 : 0
}

async function main() {
  const ts = createRequire(import.meta.url)('typescript')
  const breaches = breachesOf(readFunctions(ts))
  const exceptions = readExceptions()
  if (process.argv.includes('--refresh')) {
    const entries = refresh(breaches, exceptions)
    console.log(`Wrote ${entries.length} entries to test/fixtures/conventions-exceptions.json.`)
    return 0
  }
  return report(breaches, exceptions)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code), (e) => { console.error(e); process.exit(1) })
}
