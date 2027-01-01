// =============================================================================
// Moving an app to a new major of the SDK: what a script can safely do, and a list of everything else.
//
// Reads upgrade/<major>.json (the same table docs/upgrading-to-<major>.md is filled from) and the app's
// source, and:
//   1. plans the MECHANICAL edits: a call that only changed name, an argument that went, the manifest's
//      shared-dependency contract. Nothing that changes what the code means.
//   2. lists every other place the table says needs a person or an agent: each call to a list whose
//      shape changed, each removed call, each option that went, each thing to check at run time.
//
// That much is done from the code alone, with no types. A second step (upgrade-types.mjs) then type-checks
// the app against the new SDK and mends what the compiler says is old-shaped code reading a new-shaped
// answer: a list read from `.data` or used as an array, a field that only changed name.
//
// It finds SDK calls by what a name is BOUND to, not by its spelling: `product.get(…)` is only an SDK
// call where `product` is the SDK's export (an import, `SL.product`, or taken from one of those). A
// local variable that happens to be called `product` is never touched.
//
// Used by scripts/upgrade.mjs (the `smartlinks-upgrade` command) and by the SDK's tests.
// =============================================================================

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { typedFixes } from './upgrade-types.mjs'
import { callsToMove, callsToMoveInJson, moveSaveMethods } from './upgrade-text.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const SDK = /^@proveanything\/smartlinks(\/.*)?$/
const SOURCE = /\.(ts|tsx|js|jsx|mjs|cjs|mts|cts)$/
// `__sl` is Forge's preview host, which it puts in every app's workspace (public/__sl): it plays the page's
// host, so it does set `window.SL`, but it is not the app's code and is never released with it.
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.git', '.next', '.output', '.vite', '.turbo', 'coverage', '.forge', '.lovable', '__sl'])

/** The upgrade table for a major, from this package. */
export function loadTable(major = '3') {
  return JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'upgrade', `${major}.json`), 'utf8'))
}

/** This package's version: what an app has been moved to once the script's changes are written. */
export function ownVersion() {
  return JSON.parse(fs.readFileSync(path.join(here, '..', '..', 'package.json'), 'utf8')).version
}

/**
 * The app's record of the last run that wrote changes: `{ "sdk": "<this package's version then>" }`.
 * A change in the table may say when it arrived (`since`). One that an earlier run already made is not
 * made again. Most changes retire an old name, so a second run finds nothing; a change that REUSES a
 * name (`products.query` was the older search and is the standard query now) has no other way to tell
 * an upgraded call from one still to upgrade.
 */
export const MARKER = '.smartlinks-upgrade.json'
export function readMarker(appDir) {
  try {
    const sdk = JSON.parse(fs.readFileSync(path.join(appDir, MARKER), 'utf8')).sdk
    return typeof sdk === 'string' && /^\d+\.\d+\.\d+/.test(sdk) ? sdk : null
  } catch { return null }
}

/** -1, 0 or 1: versions in order, a pre-release (3.0.0-alpha.9) before its release and by its number. */
export function compareVersions(a, b) {
  const parse = (v) => {
    const [core, pre = ''] = String(v).split('-')
    return { core: core.split('.').map((n) => Number(n) || 0), pre: pre ? pre.split('.').map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : null }
  }
  const x = parse(a), y = parse(b)
  for (let i = 0; i < 3; i++) if ((x.core[i] || 0) !== (y.core[i] || 0)) return (x.core[i] || 0) > (y.core[i] || 0) ? 1 : -1
  if (!x.pre || !y.pre) return x.pre ? -1 : y.pre ? 1 : 0
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i], q = y.pre[i]
    if (p === q) continue
    if (p === undefined) return -1
    if (q === undefined) return 1
    if (typeof p === 'number' && typeof q === 'number') return p > q ? 1 : -1
    return String(p) > String(q) ? 1 : -1
  }
  return 0
}

/** TypeScript's parser: the app's own copy if it has one, else whatever this package can reach. */
export function loadTypeScript(appDir) {
  for (const from of [path.join(appDir, 'package.json'), path.join(here, 'package.json')]) {
    try { return createRequire(from)('typescript') } catch { /* try the next place */ }
  }
  return null
}

function sourceFiles(appDir) {
  const out = []
  const walk = (dir, depth) => {
    let entries = []
    try { entries = fs.readdirSync(dir, { withFileTypes: true }) } catch { return }
    for (const e of entries) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.') && depth < 12) walk(p, depth + 1) }
      else if (SOURCE.test(e.name) && !e.name.endsWith('.d.ts')) out.push(p)
    }
  }
  walk(appDir, 0)
  return out
}

// ── the table, indexed ───────────────────────────────────────────────────────────────────────────

export function indexTable(table, applied = null) {
  const renames = new Map() // old full name → new full name, mechanical only
  // A name renamed twice: it went to one call (`products.query` → `products.search`) and the call that then
  // took the name moved later (`products.query` → `products.admin.query`). The first is in `renames`; this
  // holds the second, for a call that `unless` shows is the newer owner.
  const renamesNext = new Map()
  const unless = new Map() // a renamed name → argument keys that show the call is the NEW owner of that name
  const removed = new Map() // name → entry (also renames a script must not do)
  const lists = new Map()
  const options = new Map() // name → [entries]
  const deletes = new Map() // name → entry: a delete whose answer is { id, deleted: true } now
  const fields = [] // entries about a field of a type: only a person or a type-check finds these
  const admin = new Map() // name → entry: an admin flag that went; `true` is now the function's twin in `.admin`
  const args = new Map() // name → entry: ids in a row became (ownId?, { named… }) (docs/conventions.md)
  const objects = new Map() // name → entry: the call's one object changed (a key renamed, an id now first, a scope laid flat)
  for (const c of table.changes) {
    // Made by an earlier run already (see readMarker).
    if (c.since && applied && compareVersions(applied, c.since) >= 0) continue
    if (c.kind === 'renamed' && c.mechanical && c.unless) unless.set(c.name, c.unless)
    if (c.kind === 'admin') admin.set(c.name, c)
    else if (c.kind === 'arguments') args.set(c.name, c)
    else if (c.kind === 'object') objects.set(c.name, c)
    else if (c.kind === 'renamed' && c.mechanical) { if (renames.has(c.name) && !c.what) renamesNext.set(c.name, c.to); else renames.set(c.name, c.to) }
    else if (c.kind === 'renamed' || c.kind === 'removed') {
      if (c.what === 'field') fields.push(c)
      else removed.set(c.name, c)
    } else if (c.kind === 'list') lists.set(c.name, c)
    else if (c.kind === 'delete') deletes.set(c.name, c)
    else if (c.kind === 'option') options.set(c.name, [...(options.get(c.name) || []), c])
  }
  const hold = new Map()
  for (const h of table.hold || []) for (const n of h.names || []) hold.set(n, h)
  const adminIf = new Set((table.adminIf && table.adminIf.namespaces) || []) // namespaces with adminIf(isAdmin)
  // A group of calls renamed whole (`contact` → `contacts`): every call that left it went to one other
  // group, and SDK 3 keeps nothing under the old name. Read from the whole table, whatever an earlier run
  // made already: an app can hold the old group under a name of its own long after its calls were moved.
  const leftFor = new Map() // a group → the groups its calls went to
  const kept = new Set() // first parts SDK 3 still uses
  for (const c of table.changes) {
    if (c.to) kept.add(String(c.to).split('.')[0])
    if (c.kind !== 'renamed' || !c.mechanical || !c.to || !c.name.includes('.') || !String(c.to).includes('.')) continue
    const [from, to] = [c.name.split('.')[0], String(c.to).split('.')[0]]
    if (from !== to) leftFor.set(from, (leftFor.get(from) || new Set()).add(to))
  }
  const groups = new Map() // old group → new group
  for (const [from, tos] of leftFor) if (tos.size === 1 && !kept.has(from)) groups.set(from, [...tos][0])
  // First parts SDK 3 has: where a name went to, and every name a change is written under in SDK 3's own words.
  const exists = new Set(kept)
  for (const c of table.changes) if (c.kind !== 'renamed' && c.kind !== 'removed' && c.kind !== 'behaviour' && c.name && !groups.has(c.name.split('.')[0])) exists.add(c.name.split('.')[0])
  return { groups, exists, renames, renamesNext, unless, removed, lists, options, deletes, fields, hold, admin, args, objects, adminIf, behaviour: table.changes.filter((c) => c.kind === 'behaviour') }
}

/**
 * The index for calls written as text. The script lists those and never rewrites them, so a run that moved the
 * code has not moved them, whatever the app's marker says. A name SDK 3 has for nothing is therefore always an
 * old one. (A name that went to one call and was then taken by another is not: only the code can tell which.)
 */
export function textIndex(table, idx) {
  const now = new Set()
  for (const c of table.changes) {
    if (c.to) now.add(c.to)
    if (!['renamed', 'removed', 'behaviour'].includes(c.kind) && c.name) now.add(c.name)
  }
  const all = indexTable(table)
  const old = (m) => [...m].filter(([name]) => !now.has(name))
  return { ...idx, renames: new Map([...old(all.renames), ...idx.renames]), removed: new Map([...old(all.removed), ...idx.removed]) }
}

// ── one file ─────────────────────────────────────────────────────────────────────────────────────

/**
 * The app's own SDK files: a file that imports the SDK and exports parts of it under its own names
 * (`export const { memberships, contacts } = SL`, `export const records = SL.app.records`,
 * `export { products } from '@proveanything/smartlinks'`). Other files import those names from it, so a
 * call through one is as much an SDK call as a direct one. Returns Map(absolute file → Map(name → SDK path)).
 */
function localSdkModules(ts, program, files) {
  const out = new Map()
  const reexports = new Map() // absolute file → the names it re-exports straight from the SDK
  for (const file of files) {
    const sf = program.getSourceFile(file)
    if (!sf || !/@proveanything\/smartlinks/.test(sf.text)) continue
    const local = new Map() // local name → SDK path
    const exported = new Map()
    const straight = new Set() // names re-exported straight from the SDK (`export { contact } from '…'`)
    const pathOf = (e) => {
      if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isNonNullExpression(e)) return pathOf(e.expression)
      if (ts.isIdentifier(e)) return local.get(e.text) || null
      if (ts.isPropertyAccessExpression(e)) { const b = pathOf(e.expression); return b ? [...b, e.name.text] : null }
      return null
    }
    const isExported = (st) => !!(st.modifiers && st.modifiers.some((m) => m.kind === ts.SyntaxKind.ExportKeyword))
    for (const st of sf.statements) {
      if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && SDK.test(st.moduleSpecifier.text) && st.importClause) {
        const c = st.importClause
        if (c.name) local.set(c.name.text, [])
        if (c.namedBindings && ts.isNamespaceImport(c.namedBindings)) local.set(c.namedBindings.name.text, [])
        if (c.namedBindings && ts.isNamedImports(c.namedBindings)) for (const sp of c.namedBindings.elements) local.set(sp.name.text, [(sp.propertyName || sp.name).text])
      } else if (ts.isVariableStatement(st) && (st.declarationList.flags & ts.NodeFlags.Const)) {
        for (const d of st.declarationList.declarations) {
          const base = d.initializer && pathOf(d.initializer)
          if (!base) continue
          if (ts.isIdentifier(d.name)) { local.set(d.name.text, base); if (isExported(st)) exported.set(d.name.text, base) }
          else if (ts.isObjectBindingPattern(d.name)) {
            for (const el of d.name.elements) {
              const key = el.propertyName || el.name
              if (el.dotDotDotToken || !ts.isIdentifier(el.name) || !ts.isIdentifier(key)) continue
              local.set(el.name.text, [...base, key.text])
              if (isExported(st)) exported.set(el.name.text, [...base, key.text])
            }
          }
        }
      } else if (ts.isExportDeclaration(st) && st.exportClause && ts.isNamedExports(st.exportClause)) {
        const fromSdk = st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier) && SDK.test(st.moduleSpecifier.text)
        for (const sp of st.exportClause.elements) {
          const inner = (sp.propertyName || sp.name).text
          const p = fromSdk ? [inner] : st.moduleSpecifier ? null : local.get(inner)
          if (p) exported.set(sp.name.text, p)
          if (p && fromSdk) straight.add(sp.name.text)
        }
      }
    }
    if (exported.size) out.set(path.resolve(file), exported)
    if (straight.size) reexports.set(path.resolve(file), straight)
  }
  return { modules: out, reexports }
}

/** Where an import in the app points: relative, or through tsconfig `paths` (`@/x` → `src/x`). */
function moduleResolver(appDir) {
  const aliases = []
  for (const name of fs.readdirSync(appDir).filter((n) => /^tsconfig.*\.json$/.test(n))) {
    try {
      const raw = fs.readFileSync(path.join(appDir, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/,(\s*[}\]])/g, '$1')
      const co = (JSON.parse(raw).compilerOptions) || {}
      const base = path.resolve(appDir, co.baseUrl || '.')
      for (const [k, v] of Object.entries(co.paths || {})) for (const t of [].concat(v)) aliases.push({ from: k.replace(/\*$/, ''), to: path.resolve(base, String(t).replace(/\*$/, '')), star: k.endsWith('*') })
    } catch { /* unreadable tsconfig: relative imports still resolve */ }
  }
  const tryFile = (p) => {
    for (const c of [p, ...['.ts', '.tsx', '.js', '.jsx', '.mjs', '.mts'].map((x) => p + x), ...['index.ts', 'index.tsx', 'index.js'].map((x) => path.join(p, x))]) {
      try { if (fs.statSync(c).isFile()) return path.resolve(c) } catch { /* next */ }
    }
    return null
  }
  return (fromFile, spec) => {
    if (spec.startsWith('.')) return tryFile(path.resolve(path.dirname(fromFile), spec))
    for (const a of aliases) if (a.star ? spec.startsWith(a.from) : spec === a.from) { const hit = tryFile(a.star ? path.join(a.to, spec.slice(a.from.length)) : a.to); if (hit) return hit }
    return null
  }
}

function analyseFile(ts, checker, sf, idx, rel, local = null) {
  const text = sf.text
  const edits = [] // { start, end, text }
  const work = [] // { kind, name, line, note, ... }
  const used = new Map() // every SDK name this file reaches (as written, and as renamed) → the first line
  const lineOf = (node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1
  const push = (kind, node, name, extra = {}) => work.push({ kind, file: rel, line: lineOf(node), name, ...extra })
  // `// sl-upgrade: ok <why>` on the line, or the line above, says a person has looked at this place and it
  // is right as it is (the first page is all that's wanted; the options come from elsewhere and carry a
  // limit). It settles what only a person can judge; it never excuses a call that no longer exists.
  const lines = text.split('\n')
  const MARK = /sl-upgrade:\s*ok\b/i
  const markedAt = (line) => MARK.test(lines[line - 1] || '') || MARK.test(lines[line - 2] || '')
  /** Is this node inside the page function handed to `all(…)` or `each(…)`? */
  const insideWalk = (node) => {
    for (let n = node.parent; n; n = n.parent) {
      if (!ts.isCallExpression(n)) continue
      const callee = n.expression
      const name = ts.isIdentifier(callee) ? callee.text : ts.isPropertyAccessExpression(callee) ? callee.name.text : ''
      if ((name === 'all' || name === 'each') && n.arguments.some((a) => a.pos <= node.pos && node.end <= a.end)) return true
    }
    return false
  }

  /**
   * Is a call's answer read where it is made? Not when the call stands on its own, is returned or is an
   * arrow's whole body (whoever gets it then is elsewhere, and the type-check sees them), or is one of a
   * list handed to Promise.all.
   */
  const answerRead = (call) => {
    let n = call
    while (n.parent && (ts.isAwaitExpression(n.parent) || ts.isParenthesizedExpression(n.parent) || ts.isNonNullExpression(n.parent) || ts.isAsExpression(n.parent))) n = n.parent
    const p = n.parent
    if (!p) return false
    if (ts.isExpressionStatement(p) || ts.isReturnStatement(p) || ts.isVoidExpression(p) || ts.isArrayLiteralExpression(p)) return false
    if (ts.isArrowFunction(p) && p.body === n) return false
    if (ts.isPropertyAccessExpression(p) && p.expression === n) {
      const method = p.name.text
      if (method === 'catch' || method === 'finally') return false
      if (method === 'then') {
        const then = p.parent
        const first = ts.isCallExpression(then) ? then.arguments[0] : null
        return !!(first && (ts.isArrowFunction(first) || ts.isFunctionExpression(first)) && first.parameters.length)
      }
    }
    return true
  }

  // 1. What the SDK's names are bound to in this file.
  const imports = new Map() // symbol → { imported, local, spec, decl }
  const namespaces = new Set() // symbols of `import * as X` / default imports of the SDK
  const viaApp = new Map() // symbol → SDK path, for names imported from the app's own SDK file
  const viaReexport = new Set() // … of those, the ones that file re-exports straight from the SDK
  for (const st of sf.statements) {
    if (local && ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && !SDK.test(st.moduleSpecifier.text) && st.importClause) {
      const target = local.resolve(sf.fileName, st.moduleSpecifier.text)
      const names = target && local.modules.get(target)
      const nb = st.importClause.namedBindings
      if (names && nb && ts.isNamedImports(nb)) {
        for (const sp of nb.elements) {
          const p = names.get((sp.propertyName || sp.name).text)
          const sy = p && checker.getSymbolAtLocation(sp.name)
          if (sy) viaApp.set(sy, p)
          if (sy && local.reexports && (local.reexports.get(target) || new Set()).has((sp.propertyName || sp.name).text)) viaReexport.add(sy)
        }
      }
    }
    if (ts.isImportDeclaration(st) && ts.isStringLiteral(st.moduleSpecifier) && SDK.test(st.moduleSpecifier.text) && st.importClause) {
      const clause = st.importClause
      if (clause.name) { const s = checker.getSymbolAtLocation(clause.name); if (s) namespaces.add(s) }
      const nb = clause.namedBindings
      if (nb && ts.isNamespaceImport(nb)) { const s = checker.getSymbolAtLocation(nb.name); if (s) namespaces.add(s) }
      if (nb && ts.isNamedImports(nb)) {
        for (const spec of nb.elements) {
          const s = checker.getSymbolAtLocation(spec.name)
          if (s) imports.set(s, { imported: (spec.propertyName || spec.name).text, local: spec.name.text, spec, decl: st })
        }
      }
    }
    // export { product } from '@proveanything/smartlinks'
    if (ts.isExportDeclaration(st) && st.moduleSpecifier && ts.isStringLiteral(st.moduleSpecifier) && SDK.test(st.moduleSpecifier.text) && st.exportClause && ts.isNamedExports(st.exportClause)) {
      for (const spec of st.exportClause.elements) {
        const name = (spec.propertyName || spec.name).text
        // A group renamed whole: re-export the new one under the name this file gives it, as for a plain name.
        if (idx.groups.has(name)) { edits.push({ start: spec.getStart(sf), end: spec.getEnd(), text: `${spec.isTypeOnly ? 'type ' : ''}${idx.groups.get(name)} as ${spec.name.text}` }); continue }
        const hit = [...idx.renames.keys(), ...idx.removed.keys()].find((n) => n === name || n.startsWith(name + '.'))
        // A whole name that only changed name: re-export the new one under the old, so nothing that imports it from this file changes.
        const plainTo = hit === name && idx.renames.get(name)
        if (plainTo && /^[A-Za-z0-9_$]+$/.test(plainTo)) { edits.push({ start: spec.getStart(sf), end: spec.getEnd(), text: `${spec.isTypeOnly ? 'type ' : ''}${plainTo} as ${spec.name.text}` }); continue }
        // A group SDK 3 still has (`contacts`): only calls inside it changed, and those are moved where they are made.
        if (hit && hit !== name && idx.exists.has(name)) continue
        if (hit) push('by-hand', spec, name, { note: `Re-exported from the SDK here. \`${name}\` is ${idx.renames.has(hit) ? 'renamed' : 'gone'} in SDK 3: change the re-export, then whatever imports it from this file.` })
      }
    }
  }

  const symbolOf = (id) => {
    if (id.parent && ts.isShorthandPropertyAssignment(id.parent) && id.parent.name === id) return checker.getShorthandAssignmentValueSymbol(id.parent)
    return checker.getSymbolAtLocation(id)
  }

  /** The SDK name an expression stands for (['products', 'list']), [] for the SDK itself, null for anything else. */
  /**
   * Is this SDK call hidden from the type-check? It is when the SDK was cast to `any` on the way to it
   * (`(SL as any).batch.list(…)`), reached through a name declared `any` (`const facets: any = SL.facets`),
   * or its result is put straight into something declared `any` (`const res: any = await x.list()`).
   * Such a call compiles whatever it does with the answer, so the type-check finishes the pass without it.
   */
  const isAny = (typeNode) => !!typeNode && typeNode.kind === ts.SyntaxKind.AnyKeyword
  /** `x as any`, or `x as unknown as { … }`: what comes after is checked against what the app wrote, not the SDK. */
  const castAway = (e) => {
    if (!ts.isAsExpression(e)) return false
    if (isAny(e.type)) return true
    let inner = e.expression
    while (ts.isParenthesizedExpression(inner)) inner = inner.expression
    return ts.isAsExpression(inner) && (isAny(inner.type) || inner.type.kind === ts.SyntaxKind.UnknownKeyword)
  }
  /** What one of the app's own functions hands back: the function, and every expression it returns. Null for anything else. */
  const returnsOf = (sym) => {
    if (sym && (sym.flags & ts.SymbolFlags.Alias)) { try { sym = checker.getAliasedSymbol(sym) } catch { return null } }
    let fn = sym && sym.declarations && sym.declarations[0]
    if (fn && ts.isVariableDeclaration(fn)) fn = fn.initializer
    if (!fn || !(ts.isFunctionDeclaration(fn) || ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) || !fn.body) return null
    const results = []
    if (!ts.isBlock(fn.body)) results.push(fn.body)
    else { const walk = (n) => { if (n !== fn && ts.isFunctionLike(n)) return; if (ts.isReturnStatement(n) && n.expression) results.push(n.expression); ts.forEachChild(n, walk) }; walk(fn.body) }
    return results.length ? { fn, results } : null
  }
  // Options built somewhere else: their type says whether they can carry `admin` (`any` might).
  const carriesAdmin = (expr, prop) => {
    const t = checker.getTypeAtLocation(expr)
    if (!t || (t.flags & ts.TypeFlags.Any)) return true
    return !!checker.getPropertyOfType(t, prop)
  }
  /**
   * Where a name was set with a cast to `any` and no type of its own (`const contactApi = (SL as any).contact`,
   * `const { segments } = SL as any`, or a const set to such a name), in this file or one it is imported
   * from: the declaration, or null. Every call through the name is as hidden as one cast where it is made.
   */
  const castWhereSet = (id, depth = 0) => {
    if (depth > 6) return null
    let sym = symbolOf(id)
    if (sym && (sym.flags & ts.SymbolFlags.Alias)) { try { const t = checker.getAliasedSymbol(sym); if (t && t !== sym) sym = t } catch { return null } }
    let decl = sym && sym.declarations && sym.declarations[0]
    if (decl && ts.isBindingElement(decl) && ts.isObjectBindingPattern(decl.parent) && ts.isVariableDeclaration(decl.parent.parent)) decl = decl.parent.parent
    if (!decl || !ts.isVariableDeclaration(decl) || decl.type || !decl.initializer) return null
    return castIn(decl.initializer, decl, depth)
  }
  /** Where the SDK is cast away inside this expression: `here` if it is in the expression itself, else where the name it starts from was set. */
  const castIn = (e, here, depth = 0) => {
    while (e) {
      if (castAway(e)) return here
      if (ts.isPropertyAccessExpression(e) || ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e) || ts.isAsExpression(e) || ts.isAwaitExpression(e)) { e = e.expression; continue }
      // `const api = getApi()`, where the app's own getApi() hands back `(SL as any).interactions`.
      if (ts.isCallExpression(e) && ts.isIdentifier(e.expression) && depth <= 6) {
        const made = returnsOf(symbolOf(e.expression))
        if (!made || (made.fn.type && !isAny(made.fn.type))) return null
        return made.results.some((r) => castIn(r, made.fn, depth + 1)) ? made.fn : null
      }
      return ts.isIdentifier(e) ? castWhereSet(e, depth + 1) : null
    }
    return null
  }
  /** For a call hidden that way: the name it goes through and where that name is set, for the report. */
  const hiddenVia = (node) => {
    let n = node
    while (n && (ts.isPropertyAccessExpression(n) || ts.isParenthesizedExpression(n) || ts.isNonNullExpression(n) || ts.isAsExpression(n))) { if (castAway(n)) return null; n = n.expression }
    const decl = n && (ts.isIdentifier(n) ? castWhereSet(n) : ts.isCallExpression(n) ? castIn(n, null) : null)
    if (!decl) return null
    const at = decl.getSourceFile()
    // The other file's path, as this one's is given: from the app's folder.
    const unix = (f) => f.replace(/\\/g, '/')
    const root = unix(sf.fileName).slice(0, unix(sf.fileName).length - rel.length)
    const file = at === sf ? rel : unix(at.fileName).startsWith(root) ? unix(at.fileName).slice(root.length) : unix(at.fileName)
    return { name: ts.isIdentifier(n) ? n.text : n.expression.getText(sf), file, line: at.getLineAndCharacterOfPosition(decl.getStart(at)).line + 1 }
  }
  const hiddenFromTypes = (node) => {
    for (let n = node; n; ) {
      if (castAway(n)) return true
      if (ts.isPropertyAccessExpression(n) || ts.isParenthesizedExpression(n) || ts.isNonNullExpression(n) || ts.isAsExpression(n)) { n = n.expression; continue }
      if (ts.isCallExpression(n) && castIn(n, n)) return true // getApi().list(…)
      if (ts.isIdentifier(n)) {
        const sym = symbolOf(n)
        const decl = sym && sym.valueDeclaration
        if (decl && ts.isVariableDeclaration(decl) && isAny(decl.type)) return true
        if (castWhereSet(n)) return true
        // A parameter typed `any`, or not typed at all; or a name declared nowhere in the file (a global like `window`).
        if (decl && ts.isParameter(decl) && (!decl.type || isAny(decl.type))) return true
        if (!sym) return true
      }
      break
    }
    // The answer goes straight into an `any`.
    let up = node.parent
    while (up && (ts.isCallExpression(up) || ts.isAwaitExpression(up) || ts.isParenthesizedExpression(up))) up = up.parent
    if (up && ts.isAsExpression(up) && isAny(up.type)) return true
    if (up && ts.isVariableDeclaration(up) && isAny(up.type)) return true
    return false
  }
  /**
   * The other ways a call is hidden from the type-check, none of which says `any` on the SDK itself:
   *  - an argument cast `as never`, `as any` or `as unknown as X`: whatever it holds is accepted;
   *  - (lists) options that can hold anything: a `Record<string, any>`, written or spread in;
   *  - (lists) the answer cast `as unknown` / `as never`, or kept in a name that is then read through one.
   * Each returns why, in words for the report, or null.
   */
  const blindCast = (typeNode) => !!typeNode && (typeNode.kind === ts.SyntaxKind.AnyKeyword || typeNode.kind === ts.SyntaxKind.NeverKeyword || typeNode.kind === ts.SyntaxKind.UnknownKeyword)
  const castBlind = (a) => {
    for (let n = a; n; n = n.expression) {
      if (ts.isAsExpression(n)) { if (blindCast(n.type)) return n.type.getText(sf) }
      else if (!ts.isParenthesizedExpression(n) && !ts.isNonNullExpression(n) && !(ts.isSatisfiesExpression && ts.isSatisfiesExpression(n))) break
    }
    return null
  }
  const blindArgs = (call) => {
    for (const a of (call && call.arguments) || []) {
      const as = castBlind(a)
      if (as) return `its arguments are cast \`as ${as}\``
    }
    return null
  }
  // Read from how the name is declared, never from the checker: this script reads the app without its
  // packages' types, so anything typed by an import looks like `any` to the checker and would be a false alarm.
  const anythingType = (tn) => !!tn && (isAny(tn)
    || (ts.isTypeReferenceNode(tn) && tn.typeName.getText(sf) === 'Record' && !!tn.typeArguments && tn.typeArguments.length === 2 && isAny(tn.typeArguments[1]))
    || (ts.isTypeLiteralNode(tn) && tn.members.some((m) => ts.isIndexSignatureDeclaration(m) && isAny(m.type))))
  const holdsAnything = (expr) => {
    const e = bare(expr)
    if (!ts.isIdentifier(e)) return false
    const sym = symbolOf(e)
    const decl = sym && sym.valueDeclaration
    return !!decl && (ts.isVariableDeclaration(decl) || ts.isParameter(decl)) && anythingType(decl.type)
  }
  const looseOptions = (call) => {
    for (const a of (call && call.arguments) || []) {
      const o = bare(a)
      if (ts.isObjectLiteralExpression(o)) {
        if (o.properties.some((pr) => ts.isSpreadAssignment(pr) && holdsAnything(pr.expression))) return 'its options are spread from an object typed to hold anything'
      } else if (holdsAnything(o)) return 'its options are typed to hold anything'
    }
    return null
  }
  const blindAnswer = (call) => {
    if (!call) return null
    let v = call
    // `await`, brackets, and a `.catch(…)` or `.finally(…)` on the promise leave it the same answer.
    for (;;) {
      const p = v.parent
      if (p && (ts.isAwaitExpression(p) || ts.isParenthesizedExpression(p))) v = p
      else if (p && ts.isPropertyAccessExpression(p) && p.expression === v && /^(catch|finally)$/.test(p.name.text) && p.parent && ts.isCallExpression(p.parent) && p.parent.expression === p) v = p.parent
      else break
    }
    const up = v.parent
    if (up && ts.isAsExpression(up) && blindCast(up.type)) return `its answer is cast \`as ${up.type.getText(sf)}\``
    // `itemsOf(await x.list(…))` where the app's own `itemsOf(page: unknown)` reads it: nothing checks what it reads.
    if (up && ts.isCallExpression(up) && ts.isIdentifier(up.expression)) {
      const at = up.arguments.indexOf(v)
      const sym = at >= 0 ? symbolOf(up.expression) : null
      let decl = sym && sym.valueDeclaration
      if (decl && ts.isVariableDeclaration(decl) && decl.initializer && (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer))) decl = decl.initializer
      const param = decl && ts.isFunctionLike(decl) && !decl.getSourceFile().isDeclarationFile ? decl.parameters[at] : null
      if (param && !param.dotDotDotToken && (!param.type || blindCast(param.type))) return `its answer is handed to \`${up.expression.text}\`, which takes ${param.type ? `\`${param.type.getText(decl.getSourceFile())}\`` : 'anything'}`
    }
    // `const res = await x.list(…)` and then `(res as any).data`: the reading is what is hidden.
    if (up && ts.isVariableDeclaration(up) && up.initializer === v && ts.isIdentifier(up.name) && !up.type) {
      const sym = checker.getSymbolAtLocation(up.name)
      let found = null
      const look = (n) => {
        if (found) return
        if (ts.isIdentifier(n) && n !== up.name && n.text === up.name.text && symbolOf(n) === sym) {
          let u = n
          while (u.parent && (ts.isParenthesizedExpression(u.parent) || ts.isNonNullExpression(u.parent))) u = u.parent
          if (u.parent && ts.isAsExpression(u.parent) && u.parent.expression === u && blindCast(u.parent.type)) found = `its answer is read through \`${up.name.text} as ${u.parent.type.getText(sf)}\``
        }
        ts.forEachChild(n, look)
      }
      let scope = up
      while (scope.parent && !ts.isFunctionLike(scope) && !ts.isSourceFile(scope)) scope = scope.parent
      look(scope)
      return found
    }
    return null
  }

  /** Is this argument an object (true), an id or other value (false), or can't the script tell (null)? */
  // `{ … } as any`, `({ … })` and `{ … } satisfies T` are the object inside.
  const bare = (a) => { while (a && (ts.isAsExpression(a) || ts.isParenthesizedExpression(a) || ts.isNonNullExpression(a) || (ts.isSatisfiesExpression && ts.isSatisfiesExpression(a)))) a = a.expression; return a }
  const objectArg = (a) => {
    a = bare(a)
    if (ts.isObjectLiteralExpression(a)) return true
    if (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a) || ts.isTemplateExpression(a) || ts.isNumericLiteral(a)) return false
    const t = checker.getTypeAtLocation(a)
    if (!t || (t.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown))) return null
    if (t.flags & (ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike)) return false
    if (t.flags & ts.TypeFlags.Object) return true
    return null
  }
  // Does this object hold only the call's named keys (true), something else (false), or can't it be told (null)?
  const namedOnly = (shape, a) => {
    a = bare(a)
    const keys = new Set(shape.from.filter((p) => p !== shape.own).map((p) => (shape.as && shape.as[p]) || p))
    if (ts.isObjectLiteralExpression(a)) {
      return a.properties.length > 0 && a.properties.every((pr) => !ts.isSpreadAssignment(pr) && pr.name && !ts.isComputedPropertyName(pr.name) && keys.has(pr.name.getText(sf).replace(/^['"]|['"]$/g, '')))
    }
    const props = checker.getTypeAtLocation(a).getProperties().map((x) => x.getName())
    if (!props.length) return null
    return props.every((p) => keys.has(p)) ? true : false
  }
  // An object written out that names one of the call's parents (`collectionId: …`) is SDK 3's named object:
  // SDK 2 passed those in a row, never as a key. So the call is in the new shape already, whatever else the
  // object holds (a field the function gained since the table was written).
  // The options may be handed over through the app's own helper (`list(given({ collectionId, cursor }))`, one that
  // leaves out what isn't set): then it is the object the helper is given that says so.
  const namesAParent = (shape, a) => {
    a = bare(a)
    if (ts.isCallExpression(a) && a.arguments.length === 1 && objectArg(a) !== false) a = bare(a.arguments[0])
    if (!ts.isObjectLiteralExpression(a)) return false
    const parents = new Set(shape.from.filter((p) => p !== shape.own && p !== shape.spread && !(shape.merge || []).includes(p) && !(shape.tail || []).includes(p) && /Id$/.test(p)).map((p) => (shape.as && shape.as[p]) || p))
    return a.properties.some((pr) => !ts.isSpreadAssignment(pr) && pr.name && !ts.isComputedPropertyName(pr.name) && parents.has(pr.name.getText(sf).replace(/^['"]|['"]$/g, '')))
  }
  const colOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).character
  /** `x as never` or `x as any` (through brackets and inner casts): the value inside, and the cast as written. */
  const wholeCast = (a) => {
    let n = a
    while (ts.isParenthesizedExpression(n)) n = n.expression
    if (!ts.isAsExpression(n) || (n.type.kind !== ts.SyntaxKind.NeverKeyword && n.type.kind !== ts.SyntaxKind.AnyKeyword)) return null
    return { inner: bare(n), text: ' as ' + n.type.getText(sf) }
  }
  const isUndefinedArg = (a) => (ts.isIdentifier(a) && a.text === 'undefined') || ts.isVoidExpression(a)
  /**
   * Rewrite an SDK 2-shaped call (ids in a row) as (ownId?, { named… }). A call already in the new shape is
   * left alone, so a second run changes nothing; a call the script can't read safely goes to a person.
   * Named values come after a spread object, so an id given here wins over one the object happens to hold.
   */
  const reshapes = [] // done after the whole file is read: see finishReshapes
  // `held` says why the call can't be moved here whatever its arguments are (see heldCalls): one already in
  // the new shape is still left alone.
  const reshape = (call, node, name, shape, dropped, adm, held = null) => {
    const args = [...call.arguments]
    const line = lineOf(node)
    const hand = (why) => { if (!markedAt(line)) push('by-hand', node, name, { to: shape.usage, note: `${why} Write it as \`${shape.usage}\`.` }) }
    if (!args.length) return
    if (args.some((a) => ts.isSpreadElement(a))) return hand('Its arguments are spread from an array, so the script can\'t move them.')
    // Already the new shape. Where nothing is spread, the new object holds only the named keys, so an SDK 2 call
    // whose own second argument was an object (`userAppData.setConfig(appId, { ...cfg, theme })`) isn't taken for it.
    // `ownNow` in the table: an id that was a key of the object and comes first now (`add(contactId, { … })`).
    if ((shape.own || shape.ownNow) && args.length === 2 && objectArg(args[0]) !== true && namesAParent(shape, args[1])) return
    if (shape.own && args.length === 2 && objectArg(args[1]) === true) {
      const fits = shape.spread ? true : namedOnly(shape, args[1])
      if (fits === true) return
      if (fits === null) return hand('Its second argument is an object built elsewhere, so the script can\'t tell which shape it is in.')
    }
    // A listener keeps the function it calls as its last argument (`tail` in the table).
    const tailCount = shape.tail ? shape.tail.length : 0
    if (!shape.own && args.length === 1 + tailCount && (objectArg(args[0]) === true || namesAParent(shape, args[0]))) return
    if (held) return hand(held)
    // A change the script can't make safely (a field inside an object changes meaning): a person writes it.
    if (shape.mechanical === false) return hand(shape.note || 'The script can\'t move its arguments safely.')
    // SDK 2 began some calls with an object (a scope, an event): `objectFirst` in the table says so.
    if (!shape.objectFirst && objectArg(args[0]) === true) return hand('Its first argument is an object, which is neither shape.')
    // A trailing flag that the table drops (an admin flag on a call that has one route) isn't moved either.
    const gone = new Set([dropped])
    for (const opt of idx.options.get(name) || []) {
      const at = typeof opt.argument === 'number' ? args[opt.argument] : null
      if (at && opt.argument === args.length - 1 && (at.kind === ts.SyntaxKind.TrueKeyword || at.kind === ts.SyntaxKind.FalseKeyword || (!ts.isObjectLiteralExpression(at) && /admin/i.test(at.getText(sf))))) gone.add(opt.argument)
    }
    const used = args.filter((a, i) => !gone.has(i))
    if (used.length > shape.from.length) return hand(`It passes ${used.length} arguments where the function took ${shape.from.length}.`)
    const plan = { line, own: null, named: [], inline: [], spread: null, spreads: [], tail: [], namedLast: !!shape.namedLast, start: args[0].getStart(sf), end: args[args.length - 1].getEnd() }
    let missingOwn = !!shape.own
    let mergeWhy = null
    shape.from.forEach((p, i) => {
      let a = used[i]
      if (!a || isUndefinedArg(a)) return
      if (p === shape.own) { plan.own = a; missingOwn = false; return }
      if (shape.tail && shape.tail.includes(p)) { plan.tail.push(a); return }
      // A second options object whose keys now sit flat beside the rest (`merge` in the table). One built
      // elsewhere is spread in whole where the table says its keys can't clash (`mergeSpread`).
      if (shape.merge && shape.merge.includes(p)) {
        if (ts.isObjectLiteralExpression(a)) { for (const pr of a.properties) plan.named.push({ key: pr.name && !ts.isSpreadAssignment(pr) ? pr.name.getText(sf) : null, node: pr, raw: true }) }
        else if (shape.mergeSpread) plan.spreads.push(a)
        else mergeWhy = `Its \`${p}\` isn't written out as an object, so its keys can't be put beside the rest.`
        return
      }
      // A filter that was passed empty says nothing: it is left out (`dropEmpty` in the table).
      if (shape.dropEmpty && shape.dropEmpty.includes(p) && ts.isObjectLiteralExpression(a) && !a.properties.length) return
      if (p === shape.spread) {
        // `{ … } as never` is the app's own way round the types, and it was on the whole argument: it goes on
        // the whole new object. Left on the part that is spread it no longer compiles (`never` can't be spread).
        const cast = wholeCast(a)
        if (cast) { plan.cast = cast.text; a = cast.inner }
        if (ts.isObjectLiteralExpression(a)) {
          plan.literal = a // kept as written, comments and all: the named keys go in at its start
          // An `admin` the admin step took out of these options doesn't come along.
          plan.inline.push(...a.properties.filter((pr) => !(adm && adm.property && pr.name && pr.name.getText(sf) === adm.property && ts.isPropertyAssignment(pr)
            && (pr.initializer.kind === ts.SyntaxKind.TrueKeyword || pr.initializer.kind === ts.SyntaxKind.FalseKeyword || isUndefinedArg(pr.initializer)))))
        } else plan.spread = a
        return
      }
      plan.named.push({ key: (shape.as && shape.as[p]) || p, node: a })
    })
    if (missingOwn) return hand(`It doesn't pass ${shape.own}.`)
    if (mergeWhy) return hand(mergeWhy)
    // The object may already hold a key that is now named (SDK 2's `submitPublicEvent(collectionId, { collectionId, … })`).
    // The same value written twice is said once, where the author wrote it; two different values are a person's.
    for (const pr of plan.inline) {
      const k = pr.name ? pr.name.getText(sf) : null
      const twin = k && plan.named.find((x) => x.key === k)
      if (!twin) continue
      const val = ts.isShorthandPropertyAssignment(pr) ? k : ts.isPropertyAssignment(pr) ? bare(pr.initializer).getText(sf) : null
      if (val === null || bare(twin.node).getText(sf) !== val) return hand(`Its object already has \`${k}\`, with another value.`)
      plan.named = plan.named.filter((x) => x !== twin)
    }
    reshapes.push(plan)
  }

  /**
   * A call whose one object changed (`kind: 'object'` in the table), in SDK 2 and in the SDK 3 alphas alike:
   *   keys     a key that has a new name               products.search({ query })        → ({ filter })
   *   lift     the thing's own id, which now comes first  assets.admin.update({ assetId, … }) → (assetId, { … })
   *   flatten  a nested object laid flat (minus `drop`)  assets.upload({ scope: { type, collectionId } }) → ({ collectionId })
   * A call already written the new way holds none of the old keys, so a second run changes nothing. An object
   * built somewhere else is a person's to change, and the SDK refuses the old shape when the call runs.
   */
  const keyOf = (pr) => (ts.isSpreadAssignment(pr) || !pr.name || ts.isComputedPropertyName(pr.name)) ? null : pr.name.getText(sf).replace(/^['"]|['"]$/g, '')
  const reobject = (call, node, name, shape, adm) => {
    const args = [...call.arguments].filter((a) => a.kind !== ts.SyntaxKind.TrueKeyword && a.kind !== ts.SyntaxKind.FalseKeyword)
    const line = lineOf(node)
    const hand = (why) => { if (!markedAt(line)) push('by-hand', node, name, { to: shape.usage, note: `${why} Write it as \`${shape.usage}\`.` }) }
    if (!args.length || args.some((a) => ts.isSpreadElement(a))) return
    const old = [...Object.keys(shape.keys || {}), shape.lift, shape.flatten].filter(Boolean)
    // What an object built elsewhere holds, as far as its type says: true, false, or null for "can't tell".
    const holdsOld = (expr) => {
      const t = checker.getTypeAtLocation(expr)
      if (!t || (t.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown))) return null
      const props = t.getProperties().map((x) => x.getName())
      if (!props.length) return null
      return old.some((k) => props.includes(k))
    }
    const elsewhere = (expr) => {
      const h = holdsOld(expr)
      if (h === false) return
      hand(h ? `Its object is built elsewhere and holds ${old.filter((k) => checker.getTypeAtLocation(expr).getProperties().some((x) => x.getName() === k)).map((k) => '`' + k + '`').join(', ')}.` : `Its object is built elsewhere, so the script can't see whether it holds ${old.map((k) => '`' + k + '`').join(' or ')}.`)
    }
    // The id already comes first: the new shape.
    if (shape.lift && args.length >= 2 && objectArg(args[0]) !== true) return
    const a = bare(args[args.length - 1])
    if (!ts.isObjectLiteralExpression(a)) { if (objectArg(a) !== false) elsewhere(a); return }
    const props = [...a.properties]
    const find = (k) => (k ? props.find((pr) => keyOf(pr) === k) : null)
    const liftP = find(shape.lift), flatP = find(shape.flatten)
    const plain = (pr) => ts.isPropertyAssignment(pr) || ts.isShorthandPropertyAssignment(pr)
    if ((liftP && !plain(liftP)) || (flatP && !plain(flatP))) return hand('Its object is written in a way the script can\'t move.')
    // A key that only changed name: an edit in place, carried along if the call's arguments move as well.
    for (const pr of props) {
      const to = shape.keys && shape.keys[keyOf(pr)]
      if (!to || !plain(pr)) continue
      if (ts.isShorthandPropertyAssignment(pr)) edits.push({ start: pr.getStart(sf), end: pr.getEnd(), text: `${to}: ${pr.name.getText(sf)}` })
      else edits.push({ start: pr.name.getStart(sf), end: pr.name.getEnd(), text: to })
    }
    const spreadIn = props.filter((pr) => ts.isSpreadAssignment(pr))
    if (shape.lift && !liftP) {
      // No id written out: it is in something spread in, or missing.
      return hand(spreadIn.length ? `Its \`${shape.lift}\` comes from an object spread in, so the script can't move it first.` : `It doesn't pass \`${shape.lift}\`.`)
    }
    if (!liftP && !flatP) { for (const sp of spreadIn) elsewhere(sp.expression); return }
    // The object is rewritten where it stands, so a cast after it (`{ … } as any`) stays. One in brackets can't take an id before it.
    for (let w = args[args.length - 1]; w !== a; w = w.expression) if (ts.isParenthesizedExpression(w)) return hand('Its object is in brackets, so the script can\'t move it.')
    const plan = { line, own: null, named: [], inline: [], spread: null, spreads: [], tail: [], namedLast: false, start: a.getStart(sf), end: a.getEnd() }
    for (const pr of props) {
      if (pr === liftP) { plan.own = ts.isShorthandPropertyAssignment(pr) ? pr.name : pr.initializer; continue }
      if (pr === flatP) {
        const v = ts.isShorthandPropertyAssignment(pr) ? pr.name : bare(pr.initializer)
        if (ts.isObjectLiteralExpression(v)) plan.inline.push(...v.properties.filter((p) => !(shape.drop || []).includes(keyOf(p))))
        else plan.spreads.push(v)
        continue
      }
      // An `admin` the admin step took out of these options doesn't come along.
      if (adm && adm.property && keyOf(pr) === adm.property && ts.isPropertyAssignment(pr)
        && (pr.initializer.kind === ts.SyntaxKind.TrueKeyword || pr.initializer.kind === ts.SyntaxKind.FalseKeyword || isUndefinedArg(pr.initializer))) continue
      // Nor does an option the API never read.
      if ((idx.options.get(name) || []).some((o) => o.ignored && o.option === keyOf(pr))) continue
      plan.inline.push(pr)
    }
    // A note at the end of a key's line (`file, // from the input`) goes with the key, as a block comment so it
    // reads the same on one line or several.
    plan.comments = new Map()
    for (const pr of plan.inline) {
      const rest = /^[ \t]*,?[ \t]*\/\/[ \t]*([^\n]*?)[ \t]*\r?(?:\n|$)/.exec(text.slice(pr.getEnd(), pr.getEnd() + 400))
      if (rest && rest[1] && !rest[1].includes('*/')) plan.comments.set(pr, '/* ' + rest[1] + ' */')
    }
    reshapes.push(plan)
  }

  /**
   * Write each moved call. Done last, so an edit inside an argument (a renamed call passed as an id) is
   * carried into the new text, and an edit the move makes unneeded (a dropped flag) is dropped with it.
   * Inner calls first, so a moved call inside another's argument is carried the same way.
   */
  const finishReshapes = () => {
    reshapes.sort((a, b) => (a.end - a.start) - (b.end - b.start))
    for (const r of reshapes) {
      const nodes = [r.own, r.spread, ...r.spreads, ...r.tail, ...r.named.map((x) => x.node), ...r.inline].filter(Boolean)
      const inside = edits.filter((e) => e.start >= r.start && e.end <= r.end)
      const textOf = (n) => {
        const a = n.getStart(sf), b = n.getEnd()
        const mine = inside.filter((e) => e.start >= a && e.end <= b).sort((x, y) => y.start - x.start)
        let t = text.slice(a, b)
        for (const e of mine) t = t.slice(0, e.start - a) + e.text + t.slice(e.end - a)
        // Inner lines are laid out against the indent of the line the value starts on.
        const ls = text.lastIndexOf("\n", a - 1) + 1
        return { text: t, col: (/^[ \t]*/.exec(text.slice(ls, a)) || [""])[0].length }
      }
      for (const e of inside) edits.splice(edits.indexOf(e), 1)
      const named = [
        ...r.spreads.map((x) => { const v = textOf(x); const plain = ts.isIdentifier(x) || ts.isPropertyAccessExpression(x) || ts.isCallExpression(x) || ts.isParenthesizedExpression(x); return { text: '...' + (plain ? v.text : '(' + v.text + ')'), col: v.col } }),
        ...r.named.map((x) => { const v = textOf(x.node); return { text: x.raw || v.text === x.key ? v.text : `${x.key}: ${v.text}`, col: v.col } }),
      ]
      // The own id, the object, then a listener's function.
      const written = (obj) => [r.own ? textOf(r.own).text : null, obj + (r.cast || ''), ...r.tail.map((x) => textOf(x).text)].filter((x) => x != null).join(', ')
      if (r.literal) {
        // Keep the caller's object as it is written (its comments, its layout) and put the named keys first.
        const lt = textOf(r.literal).text
        const inner = lt.slice(1, -1)
        const ind = (/\n([ \t]*)\S/.exec(lt) || [])[1]
        let obj
        if (!named.length) obj = lt
        else if (!inner.trim()) obj = `{ ${named.map((x) => x.text).join(', ')} }`
        else if (ind != null && /^[ \t]*\n/.test(inner)) obj = '{\n' + named.map((x) => ind + x.text + ',').join('\n') + inner + '}'
        // The object's own keys first where the table says the named one reads better after (`namedLast`).
        else if (r.namedLast && !inner.includes('\n')) obj = '{ ' + inner.trim().replace(/,$/, '') + ', ' + named.map((x) => x.text).join(', ') + ' }'
        else obj = '{ ' + named.map((x) => x.text).join(', ') + ', ' + inner.trimStart() + '}'
        edits.push({ start: r.start, end: r.end, text: written(obj) })
        continue
      }
      const parts = r.spread ? [{ ...textOf(r.spread), text: '...' + textOf(r.spread).text }, ...named] : [...named, ...r.inline.map((x) => { const v = textOf(x); const note = r.comments && r.comments.get(x); return note ? { ...v, text: v.text + ' ' + note } : v })]
      const flat = parts.map((x) => x.text).join(', ')
      let obj
      if (flat.includes('\n') || flat.length > 90) {
        const indent = (/^\s*/.exec(lines[r.line - 1] || '') || [''])[0]
        // Each part keeps its own inner layout, moved to sit one step in from the call's line.
        const rebase = (x) => x.text.split('\n').map((l, k) => k === 0 ? indent + '  ' + l : indent + '  ' + l.slice(Math.min(x.col, (/^ */.exec(l) || [''])[0].length))).join('\n')
        obj = '{\n' + parts.map(rebase).join(',\n') + ',\n' + indent + '}'
      } else obj = parts.length ? `{ ${flat} }` : '{}'
      edits.push({ start: r.start, end: r.end, text: written(obj) })
    }
  }

  /**
   * An SDK function that is named without being called, and whose arguments changed: a variable that holds one
   * of two (`const call = admin ? SL.functions.callAdmin : SL.functions.call`), a function handed to something
   * else (`{ load: SL.products.get }`). Its name is changed where it stands, so the call has to be looked at
   * where it is made. Where this file shows the calls, each one still in the SDK 2 shape is listed; where it
   * doesn't, the place the function is handed on is. (`const get = SL.products.get` needs none of this: calls
   * through a name for one function are followed and moved like any other.)
   */
  const heldListed = new Set()
  const heldCalls = (node, name, shape) => {
    const isName = (p, n) => (ts.isVariableDeclaration(p) || ts.isBindingElement(p) || ts.isParameter(p) || ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p) || ts.isMethodDeclaration(p)) && (p.name === n || p.propertyName === n)
    if (!node.parent || isName(node.parent, node)) return
    const HELD = 'Its function is held in a variable, so the script can\'t move its arguments.'
    const listed = (at) => { if (heldListed.has(at)) return true; heldListed.add(at); return false }
    const callAt = (call) => {
      if (heldListed.has(call.pos)) return
      const before = work.length
      reshape(call, call.expression, name, shape, -1, null, HELD)
      if (work.length > before) heldListed.add(call.pos)
    }
    // Up through brackets, casts and choices, to the whole value.
    let v = node, chosen = false
    for (;;) {
      const p = v.parent
      if (ts.isParenthesizedExpression(p) || ts.isAsExpression(p) || ts.isNonNullExpression(p) || (ts.isSatisfiesExpression && ts.isSatisfiesExpression(p))) { v = p; continue }
      if (ts.isConditionalExpression(p) && p.condition !== v) { v = p; chosen = true; continue }
      if (ts.isBinaryExpression(p) && [ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.AmpersandAmpersandToken].includes(p.operatorToken.kind)) {
        if (p.left === v && p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) return // only asked whether it is there
        v = p; chosen = true; continue
      }
      break
    }
    const p = v.parent
    if (ts.isCallExpression(p) && p.expression === v) return callAt(p) // (admin ? a : b)(…)
    // Asked about, not handed on: `typeof x`, `if (x)`, `x === y`, `x.mock…`.
    if (ts.isTypeOfExpression(p) || ts.isPrefixUnaryExpression(p) || ts.isIfStatement(p) || ts.isConditionalExpression(p) || ts.isBinaryExpression(p) && p.operatorToken.kind !== ts.SyntaxKind.EqualsToken || ts.isExpressionStatement(p) || ts.isPropertyAccessExpression(p)) return
    // A test's stand-in or a check on one: the test says so itself when it runs.
    if (ts.isCallExpression(p) && /^(?:(?:vi|jest)\.mocked|mocked|expect)$/.test(p.expression.getText(sf))) return
    const elsewhere = () => {
      if (!listed(v.pos) && !markedAt(lineOf(node))) push('by-hand', node, name, { to: shape.usage, note: `Handed on here, not called, and its arguments changed. Find where it is called and write that as \`${shape.usage}\`; then note it here (\`// sl-upgrade: ok <why>\`).` })
    }
    if (ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) {
      const constant = ts.isVariableDeclarationList(p.parent) && (p.parent.flags & ts.NodeFlags.Const)
      if (constant && !chosen) return // one function under another name: followed (sdkPath)
      const st = p.parent.parent
      const exported = ts.isVariableStatement(st) && st.modifiers && st.modifiers.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      const sym = checker.getSymbolAtLocation(p.name)
      let away = !!exported
      const look = (n) => {
        if (ts.isIdentifier(n) && n !== p.name && n.text === p.name.text && symbolOf(n) === sym) {
          let u = n
          while (ts.isParenthesizedExpression(u.parent) || ts.isAsExpression(u.parent) || ts.isNonNullExpression(u.parent)) u = u.parent
          if (ts.isCallExpression(u.parent) && u.parent.expression === u) callAt(u.parent)
          else if (!ts.isTypeQueryNode(u.parent) && !ts.isTypeOfExpression(u.parent) && !ts.isPrefixUnaryExpression(u.parent) && !ts.isIfStatement(u.parent)) away = true
        }
        ts.forEachChild(n, look)
      }
      look(sf)
      if (away) elsewhere()
      return
    }
    elsewhere()
  }

  /** A flag simple enough to move into `adminIf(…)`: a name, a property of one, or either negated. */
  const simpleFlag = (a) => {
    let n = a
    while (n && (ts.isParenthesizedExpression(n) || (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.ExclamationToken))) n = ts.isParenthesizedExpression(n) ? n.expression : n.operand
    for (let m = n; m; m = m.expression) {
      if (ts.isIdentifier(m) || m.kind === ts.SyntaxKind.ThisKeyword) return a.getText(sf)
      if (!ts.isPropertyAccessExpression(m)) return null
    }
    return null
  }
  /** `ns.fn(…, isAdmin)` → `ns.adminIf(isAdmin).fn(…)`, where the namespace has the switch. */
  const switchTo = (node, adm, flag) => {
    const ns = adm.to.split('.').slice(0, -2).join('.')
    if (adm.adminOnly || !flag || !idx.adminIf.has(ns) || !ts.isPropertyAccessExpression(node)) return false
    edits.push({ start: node.name.getStart(sf), end: node.name.getStart(sf), text: `adminIf(${flag}).` })
    switched.add(node)
    return true
  }
  const switched = new Set() // calls that go through the switch: the business's at times, the public one at others
  /**
   * An option the public function's API never read, on a call that is the business's at times: it can't just
   * be taken out, since the business's own function may read it.
   */
  const sharedOption = (call, node, name) => {
    if (markedAt(lineOf(node))) return
    const twin = name.split('.'); twin.splice(-1, 0, 'admin')
    const inAdmin = new Set((idx.options.get(twin.join('.')) || []).map((o) => o.option))
    const keys = objectKeys(call)
    for (const opt of idx.options.get(name) || []) {
      if (opt.ignored && !inAdmin.has(opt.option) && keys.has(opt.option)) push('option', node, name, { option: opt.option, note: `${opt.note} This call goes both ways: pass it only as the business (\`...(isAdmin ? { ${opt.option} } : {})\`).` })
    }
  }

  /**
   * The SDK name a symbol declared in another of the app's files stands for: an SDK import there, a name
   * destructured from the SDK, or a const set to part of it. Null for anything else.
   */
  const pathOfDeclared = (sym, depth) => {
    if (depth > 8) return null
    const decl = sym.declarations && sym.declarations[0]
    if (!decl) return null
    const fromSdk = (d) => { let n = d; while (n && !ts.isImportDeclaration(n)) n = n.parent; return !!(n && ts.isStringLiteral(n.moduleSpecifier) && SDK.test(n.moduleSpecifier.text)) }
    if (ts.isNamespaceImport(decl) || ts.isImportClause(decl)) return fromSdk(decl) ? [] : null
    if (ts.isImportSpecifier(decl)) return fromSdk(decl) ? [(decl.propertyName || decl.name).text] : null
    // A module the SDK's own types declare (an alias resolved all the way through).
    if (ts.isSourceFile(decl) && /[\\/]@proveanything[\\/]smartlinks[\\/]/.test(decl.fileName)) return []
    if (ts.isBindingElement(decl) && ts.isObjectBindingPattern(decl.parent) && ts.isVariableDeclaration(decl.parent.parent) && decl.parent.parent.initializer) {
      const base = sdkPath(decl.parent.parent.initializer, depth + 1)
      const key = decl.propertyName || decl.name
      return base && ts.isIdentifier(key) ? [...base, key.text] : null
    }
    if (ts.isVariableDeclaration(decl) && decl.initializer && ts.isVariableDeclarationList(decl.parent) && (decl.parent.flags & ts.NodeFlags.Const)) return sdkPath(decl.initializer, depth + 1)
    return null
  }

  // The SDK loaded by the app itself: `await import('@proveanything/smartlinks')`, a variable typed
  // `typeof import('@proveanything/smartlinks')`, or a helper of the app's own that hands either back
  // (`const sl = await getSL()`). Read from the code, since this script resolves no packages.
  const isSdkImportCall = (e) => ts.isCallExpression(e) && e.expression.kind === ts.SyntaxKind.ImportKeyword
    && e.arguments.length === 1 && ts.isStringLiteralLike(e.arguments[0]) && SDK.test(e.arguments[0].text)
  const typedAsSdk = (decl) => !!(decl && (ts.isVariableDeclaration(decl) || ts.isParameter(decl)) && decl.type
    && /typeof import\((['"])@proveanything\/smartlinks(-v3)?\1\)/.test(decl.type.getText()))
  /** The part of the SDK a helper hands back (`[]` for all of it, `['interactions']` for a group): the same one every time, or null. */
  const handsBack = (sym, depth) => {
    if (!sym || depth > 6) return null
    const made = returnsOf(sym)
    if (!made) return null
    const paths = made.results.map((r) => sdkPath(r, depth + 1))
    return paths.every((p) => p && p.join('.') === (paths[0] || []).join('.')) ? paths[0] : null
  }
  const sdkPath = (node, depth = 0) => {
    if (!node || depth > 8) return null
    if (ts.isParenthesizedExpression(node) || ts.isNonNullExpression(node) || ts.isAsExpression(node) || ts.isAwaitExpression(node)) return sdkPath(node.expression, depth + 1)
    if (ts.isCallExpression(node)) {
      if (isSdkImportCall(node)) return []
      return ts.isIdentifier(node.expression) ? handsBack(symbolOf(node.expression), depth + 1) : null
    }
    if (ts.isIdentifier(node)) {
      const sym = symbolOf(node)
      if (sym && imports.has(sym)) return [imports.get(sym).imported]
      if (sym && namespaces.has(sym)) return []
      if (sym && viaApp.has(sym)) return viaApp.get(sym)
      // const { product } = SL   ·   const records = SL.app.records
      const decl = sym && sym.declarations && sym.declarations[0]
      if (decl && ts.isBindingElement(decl) && ts.isObjectBindingPattern(decl.parent) && ts.isVariableDeclaration(decl.parent.parent) && decl.parent.parent.initializer) {
        const base = sdkPath(decl.parent.parent.initializer, depth + 1)
        const key = decl.propertyName || decl.name
        if (base && ts.isIdentifier(key)) return [...base, key.text]
      }
      if (decl && ts.isVariableDeclaration(decl) && ts.isIdentifier(decl.name) && decl.initializer && decl.initializer !== node
        && ts.isVariableDeclarationList(decl.parent) && (decl.parent.flags & ts.NodeFlags.Const)) {
        const base = sdkPath(decl.initializer, depth + 1)
        if (base) return base
      }
      // A name the app set up from the SDK in a file of its own and imports here
      // (`export const { memberships } = SL` in lib/sl.ts, then `import { memberships } from '@/lib/sl'`).
      if (sym && (sym.flags & ts.SymbolFlags.Alias)) {
        let target = null
        try { target = checker.getAliasedSymbol(sym) } catch { /* unresolved */ }
        const viaFile = target && target !== sym && pathOfDeclared(target, depth + 1)
        if (viaFile) return viaFile
      }
      // The SDK handed over by a host is called SL by convention (window.SL, host.SL, a prop named SL).
      if (node.text === 'SL' || node.text === 'SL3') return []
      if (typedAsSdk(decl)) return []
      return null
    }
    if (ts.isPropertyAccessExpression(node)) {
      if (node.name.text === 'SL' || node.name.text === 'SL3') return []
      const base = sdkPath(node.expression, depth + 1)
      return base ? [...base, node.name.text] : null
    }
    return null
  }

  // ── a group the app holds under a name of its own ───────────────────────────────────────────────────────
  // `const contactApi = (SL as any).contact`, `const { contact } = SL`. Calls made through such a name are
  // moved where they are made; the group is renamed where the app takes it from the SDK. Left as it was, the
  // name stands for a group SDK 3 doesn't have, and as it is often `any`, no type-check says so.
  const through = (e) => { while (e && (ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e) || ts.isAsExpression(e) || ts.isAwaitExpression(e))) e = e.expression; return e }
  const groupEdits = new Set() // where a group's name was rewritten: once per place
  const renameGroup = (token, text) => {
    if (groupEdits.has(token.getStart(sf))) return
    groupEdits.add(token.getStart(sf))
    edits.push({ start: token.getStart(sf), end: token.getEnd(), text })
  }
  /** Is this expression the SDK itself? In another of the app's files it is read from the code alone. */
  const isSdkItself = (e) => {
    if (!e) return false
    if (e.getSourceFile() === sf) { const p = sdkPath(e); return !!p && p.length === 0 }
    e = through(e)
    if (isSdkImportCall(e)) return true
    if (ts.isPropertyAccessExpression(e)) return e.name.text === 'SL' || e.name.text === 'SL3'
    if (!ts.isIdentifier(e)) return false
    if (e.text === 'SL' || e.text === 'SL3') return true
    const sym = checker.getSymbolAtLocation(e)
    const d = sym && sym.declarations && sym.declarations[0]
    if (!d || !(ts.isNamespaceImport(d) || ts.isImportClause(d))) return false
    let n = d; while (n && !ts.isImportDeclaration(n)) n = n.parent
    return !!(n && ts.isStringLiteral(n.moduleSpecifier) && SDK.test(n.moduleSpecifier.text))
  }
  /**
   * Is the name `id` set straight from the SDK's `group`, in this file or one it is imported from
   * (`const x = SL.contact`, `const { contact: x } = SL`, `const y = x`)? The visit renames the group at
   * that place, in whichever file it is, so a call through the name needs nothing more.
   */
  const groupSetBy = (id, group, depth = 0) => {
    if (depth > 6 || !id || !ts.isIdentifier(id)) return false
    let sym = symbolOf(id)
    // Re-exported straight from the SDK by one of the app's files (`export { contact } from '…'`): renamed there.
    if (sym && viaReexport.has(sym)) { const p = viaApp.get(sym); return !!p && p.length === 1 && p[0] === group }
    if (sym && (sym.flags & ts.SymbolFlags.Alias)) { try { const t = checker.getAliasedSymbol(sym); if (t && t !== sym) sym = t } catch { return false } }
    const decl = sym && sym.declarations && sym.declarations[0]
    if (!decl) return false
    if (ts.isBindingElement(decl)) {
      const key = decl.propertyName || decl.name
      const made = ts.isObjectBindingPattern(decl.parent) && ts.isVariableDeclaration(decl.parent.parent) ? decl.parent.parent : null
      return !!made && !!made.initializer && ts.isIdentifier(key) && key.text === group && isSdkItself(made.initializer)
    }
    if (!ts.isVariableDeclaration(decl) || !decl.initializer) return false
    const reads = (e, d) => {
      let from = through(e)
      // `SL.contact`, or further in (`SL.contact.admin`): the group is the part read off the SDK itself.
      while (ts.isPropertyAccessExpression(from)) {
        if (from.name.text === group && isSdkItself(from.expression)) return true
        from = through(from.expression)
      }
      // `const api = getApi()`: read off it inside that function, in whichever file it is.
      if (ts.isCallExpression(from) && ts.isIdentifier(from.expression) && d <= 6) {
        const made = returnsOf(symbolOf(from.expression))
        return !!made && made.results.every((r) => reads(r, d + 1))
      }
      return ts.isIdentifier(from) ? groupSetBy(from, group, d + 1) : false
    }
    return reads(decl.initializer, depth)
  }

  /**
   * The SDK, or a part of it, cast away and then handed to something this script doesn't follow: an argument,
   * a prop, a value in an object, a helper that returns now one part and now another. Whatever is called on it
   * there is out of sight of the type-check and of every pass, so the place itself is reported.
   */
  const castAndHandedOn = (root) => {
    let top = root
    const on = (p, n) => (ts.isPropertyAccessExpression(p) && p.expression === n) || ts.isParenthesizedExpression(p) || ts.isNonNullExpression(p) || ts.isAsExpression(p)
    while (top.parent && on(top.parent, top)) top = top.parent
    const path = sdkPath(top)
    if (!path || !castIn(top, top)) return null
    let n = top
    for (let p = n.parent; p; n = p, p = p.parent) {
      if (ts.isParenthesizedExpression(p) || ts.isAsExpression(p) || ts.isNonNullExpression(p)) continue
      if (ts.isConditionalExpression(p) && p.condition !== n) continue
      if (ts.isBinaryExpression(p) && (p.operatorToken.kind === ts.SyntaxKind.BarBarToken || p.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || (p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && p.right === n))) continue
      const fn = ts.isReturnStatement(p) ? ts.findAncestor(p, ts.isFunctionLike) : ts.isArrowFunction(p) && p.body === n ? p : null
      if (fn) {
        // A helper whose every call is followed (see handsBack) hides nothing.
        const id = fn.name || (fn.parent && ts.isVariableDeclaration(fn.parent) ? fn.parent.name : null)
        return id && ts.isIdentifier(id) && handsBack(checker.getSymbolAtLocation(id), 0) ? null : { top, path }
      }
      const gives = (ts.isCallExpression(p) && p.expression !== n) || ts.isJsxExpression(p) || ts.isArrayLiteralExpression(p)
        || (ts.isPropertyAssignment(p) && p.initializer === n)
        || (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.EqualsToken && p.right === n)
        // `const api = a || b`: a name set to one thing or another is not followed either.
        || (ts.isVariableDeclaration(p) && p.initializer === n && through(n) !== through(top))
      return gives ? { top, path } : null
    }
    return null
  }

  // 2. Every use of an SDK name.
  const refs = new Map() // import symbol → [identifier]
  const renameRefs = new Map() // import symbol → [{ id, to }]: uses a script may rename
  const listTypeRefs = new Map() // import symbol → [{ id, of, entry }]: a removed type that was only ever "a list of X"
  const seen = new Set() // "name@pos": one entry per place

  const objectKeys = (call) => {
    const keys = new Set()
    const named = (p) => p.name && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))
    // The object as written: through a cast (`{ … } as never`), and one step back to where a name was set
    // (`const params = { sort, offset }` passed or spread in here), so an option that went is seen there too.
    const written = (e) => {
      const o = bare(e)
      if (ts.isObjectLiteralExpression(o)) return o
      if (!ts.isIdentifier(o)) return null
      const sym = symbolOf(o)
      const decl = sym && sym.valueDeclaration
      const init = decl && ts.isVariableDeclaration(decl) && decl.initializer ? bare(decl.initializer) : null
      return init && ts.isObjectLiteralExpression(init) ? init : null
    }
    const objects = []
    for (const arg of call.arguments || []) {
      const o = written(arg)
      if (!o) continue
      objects.push(o)
      // Spread in from a name set in this file: its keys are this call's too.
      if (o === bare(arg)) for (const pr of o.properties) { if (ts.isSpreadAssignment(pr)) { const s = written(pr.expression); if (s) objects.push(s) } }
    }
    for (const a of objects) {
      for (const p of a.properties) {
        if (!named(p)) continue
        keys.add(p.name.text)
        // One level down, for options that sat inside another (`query.search`, `page.offset`):
        // the keys written out, or "anything" when the inner object isn't written here.
        if (ts.isPropertyAssignment(p) && ts.isObjectLiteralExpression(p.initializer)) {
          for (const q of p.initializer.properties) { if (named(q)) keys.add(p.name.text + '.' + q.name.text); else keys.add(p.name.text + '.*') }
        } else keys.add(p.name.text + '.*')
      }
    }
    return keys
  }
  /** Does a call's options object carry `option` (which may be `outer.inner`)? */
  const carries = (keys, option) => {
    if (!option.includes('.')) return keys.has(option)
    return keys.has(option) || keys.has(option.split('.')[0] + '.*')
  }

  const visit = (node) => {
    // `import('@proveanything/smartlinks').Old`: a type named without importing it.
    if (ts.isImportTypeNode(node) && node.qualifier && ts.isIdentifier(node.qualifier) && ts.isLiteralTypeNode(node.argument) && ts.isStringLiteral(node.argument.literal) && SDK.test(node.argument.literal.text)) {
      const to = idx.renames.get(node.qualifier.text)
      if (to && /^[A-Za-z0-9_$]+$/.test(to)) edits.push({ start: node.qualifier.getStart(sf), end: node.qualifier.getEnd(), text: to })
    }
    // `SL.Old` as a type, where SL is the whole SDK (`import * as SL`).
    if (ts.isQualifiedName(node) && ts.isIdentifier(node.left) && namespaces.has(symbolOf(node.left))) {
      const to = idx.renames.get(node.right.text)
      if (to && /^[A-Za-z0-9_$]+$/.test(to)) edits.push({ start: node.right.getStart(sf), end: node.right.getEnd(), text: to })
    }
    if (ts.isIdentifier(node) && node.parent && !(ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) && !markedAt(lineOf(node))) {
      const out = castAndHandedOn(node)
      if (out) push('untyped', out.top, out.path.join('.') || 'the SDK', { hidden: 'cast away and handed on, so no call made with it can be checked', note: 'The SDK is cast away here and handed to code this script doesn\'t follow. Take the cast away, or go through every call made with it against docs/upgrading-to-3.md and mark this place `// sl-upgrade: ok`.' })
    }
    if (ts.isIdentifier(node)) {
      const sym = symbolOf(node)
      const imp = sym && imports.get(sym)
      if (imp && node !== imp.spec.name && node !== imp.spec.propertyName) refs.set(sym, [...(refs.get(sym) || []), node])
    }
    // A group renamed whole, read off the SDK itself: `SL.contact`, `(SL as any).contact`, `host.SL.contact`,
    // kept in a name or at the head of a call. SDK 3 has no such group, whatever is read off it next.
    if (ts.isPropertyAccessExpression(node) && idx.groups.has(node.name.text) && isSdkItself(node.expression)) renameGroup(node.name, idx.groups.get(node.name.text))
    // … and taken apart from it: `const { contact } = SL` keeps its own name for it (`{ contacts: contact }`).
    if (ts.isBindingElement(node) && !node.dotDotDotToken && ts.isObjectBindingPattern(node.parent) && ts.isVariableDeclaration(node.parent.parent) && node.parent.parent.initializer) {
      const key = node.propertyName || node.name
      if (ts.isIdentifier(key) && idx.groups.has(key.text) && isSdkItself(node.parent.parent.initializer)) {
        renameGroup(key, node.propertyName ? idx.groups.get(key.text) : `${idx.groups.get(key.text)}: ${key.text}`)
      }
    }

    // `x.adminIf(true).fn` is `x.admin.fn`, and `x.adminIf(false).fn` is `x.fn`: the switch is for a flag that varies.
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'adminIf'
      && node.arguments.length === 1 && node.parent && ts.isPropertyAccessExpression(node.parent) && node.parent.expression === node
      && sdkPath(node.expression.expression)) {
      const v = node.arguments[0]
      if (v.kind === ts.SyntaxKind.TrueKeyword) edits.push({ start: node.expression.name.getStart(sf), end: node.getEnd(), text: 'admin' })
      else if (v.kind === ts.SyntaxKind.FalseKeyword) edits.push({ start: node.expression.expression.getEnd(), end: node.getEnd(), text: '' })
      // A function renamed inside its namespace is renamed through the switch too
      // (`products.adminIf(isAdmin).query` → `.search`): the switch only reaches functions both sides have.
      const ns = sdkPath(node.expression.expression).join('.')
      const fn = node.parent.name
      const to = idx.renames.get(`${ns}.${fn.text}`)
      if (to && to.startsWith(ns + '.') && !to.slice(ns.length + 1).includes('.')) edits.push({ start: fn.getStart(sf), end: fn.getEnd(), text: to.slice(ns.length + 1) })
      const made = node.parent.parent
      if (v.kind !== ts.SyntaxKind.TrueKeyword && v.kind !== ts.SyntaxKind.FalseKeyword && ts.isCallExpression(made) && made.expression === node.parent) sharedOption(made, node.parent, `${ns}.${fn.text}`)
    }

    const isChainTop = (ts.isPropertyAccessExpression(node) || ts.isIdentifier(node))
      && !(node.parent && ts.isPropertyAccessExpression(node.parent) && node.parent.name === node)
      && !(node.parent && (ts.isImportSpecifier(node.parent) || ts.isExportSpecifier(node.parent) || ts.isImportClause(node.parent) || ts.isNamespaceImport(node.parent)))
    if (isChainTop) {
      const p = sdkPath(node)
      if (p && p.length) {
        let name = p.join('.')
        if (!used.has(name)) used.set(name, lineOf(node))
        const call = node.parent && ts.isCallExpression(node.parent) && node.parent.expression === node ? node.parent : null

        // A name that was handed to another call (`products.query`): arguments that only the new owner
        // takes show this call is that one already, so it keeps its name.
        const newOwner = call && idx.unless.has(name) && call.arguments.some((a) => ts.isObjectLiteralExpression(a)
          && a.properties.some((pr) => pr.name && !ts.isComputedPropertyName(pr.name) && idx.unless.get(name).includes(pr.name.getText(sf).replace(/^['"]|['"]$/g, ''))))

        // A call that only changed name.
        const renamedTo = !idx.renames.has(name) ? null : newOwner ? idx.renamesNext.get(name) || null : idx.renames.get(name)
        if (renamedTo) {
          const to = renamedTo
          const [fromHead, toHead] = [name.split('.')[0], to.split('.')[0]]
          const [fromLast, toLast] = [name.split('.').pop(), to.split('.').pop()]
          // What follows the namespace's first part changed: the last part (jobs.listJobs → jobs.list), a path
          // inside the namespace (asset.listAdmin → assets.admin.list, products.update → products.admin.update),
          // or a part that went (ai.public.sessions.create → ai.sessions.create). The code may reach the call
          // through a name of its own (`records.remove` where `records` is `SL.app.records`): then only the
          // parts written out are rewritten, and only if the parts behind that name are unchanged.
          const from = name.split('.'), toParts = to.split('.')
          if (p.length > 1 && from.slice(1).join('.') !== toParts.slice(1).join('.') && ts.isPropertyAccessExpression(node) && node.name.text === fromLast) {
            let cur = node; const names = [] // the name tokens written out, last first
            while (names.length < from.length - 1 && ts.isPropertyAccessExpression(cur) && cur.name.text === from[from.length - 1 - names.length]) { names.push(cur.name); cur = cur.expression }
            names.reverse()
            const behind = from.length - names.length // parts the expression `cur` stands for
            if (behind === 1 || (toParts.length > behind && from.slice(1, behind).every((part, k) => part === toParts[k + 1]))) {
              // Only from the first part that differs, so an edit made just before the call's name by another
              // step (the admin flag's `.admin`) is not written over.
              const was = from.slice(behind), now = toParts.slice(behind)
              let same = 0
              while (same < was.length - 1 && same < now.length - 1 && was[same] === now[same]) same++
              edits.push({ start: names[same].getStart(sf), end: node.getEnd(), text: now.slice(same).join('.') })
            } else {
              push('by-hand', node, name, { to, note: `Renamed to \`${to}\`, but reached here through another name: rename it by hand.` })
            }
          }
          // The first part changed: `product` in product.get, or the whole of a type's name.
          let head = node
          for (let i = p.length; i > 1 && ts.isPropertyAccessExpression(head); i--) head = head.expression
          while (ts.isParenthesizedExpression(head) || ts.isNonNullExpression(head) || ts.isAsExpression(head)) head = head.expression
          if (fromHead === toHead) {
            // Same namespace: only the function's name changed, and that is done above.
          } else if (ts.isPropertyAccessExpression(head) && head.name.text === fromHead) {
            renameGroup(head.name, toHead) // SL.product → SL.products
          } else if (ts.isIdentifier(head) && imports.has(symbolOf(head)) && imports.get(symbolOf(head)).imported === fromHead) {
            const sym = symbolOf(head)
            renameRefs.set(sym, [...(renameRefs.get(sym) || []), { id: head, to: toHead }])
          } else if (ts.isIdentifier(head) && idx.groups.get(fromHead) === toHead && groupSetBy(head, fromHead)) {
            // A name of the app's own for the group (`contactApi.list`): renamed where that name is set.
          } else {
            push('by-hand', node, name, { to, note: `Renamed to \`${to}\`, but reached here through another name: rename it by hand.` })
          }
          name = to
        }

        // A call under a group SDK 3 doesn't have, by a name the table never had (`contact.admin.list`): its
        // function was moved and its group was not. That is what an earlier version of this script left
        // of a call made through a name of the app's own. The group is renamed where the app takes it from the
        // SDK (see the visit); where the script can't find that place a person must, since the name is often
        // `any` and nothing else will say. From here on the call is read by its SDK 3 name.
        if (!renamedTo && p.length > 1 && idx.groups.has(p[0]) && !idx.renames.has(name) && !idx.removed.has(name)) {
          const to = idx.groups.get(p[0])
          let head = node
          for (let i = p.length; i > 1 && ts.isPropertyAccessExpression(head); i--) head = head.expression
          head = through(head)
          // Said once, at the whole name: `contact.admin` on the way to `contact.admin.list` is the same place.
          const partOfLonger = node.parent && ts.isPropertyAccessExpression(node.parent) && node.parent.expression === node
          if (!partOfLonger && ts.isIdentifier(head) && !imports.has(symbolOf(head)) && !groupSetBy(head, p[0])) {
            push('by-hand', node, name, { to: [to, ...p.slice(1)].join('.'), note: `\`${p[0]}\` is \`${to}\` in SDK 3, and \`${head.text}\` still stands for the old one: rename it where \`${head.text}\` is set.` })
          }
          name = [to, ...p.slice(1)].join('.')
        }

        // The admin flag went. `true` is the function's twin in `.admin` (the flag dropped); `false` or nothing is
        // the plain function, which is the public one, as before. A flag the script can't read is left to a
        // person. Run again, a moved call is `x.admin.fn` and a plain one has no flag, so nothing changes twice.
        let dropped = -1 // an argument the admin step took out
        const workBefore = work.length
        const adm = call && idx.admin.get(name)
        if (adm && adm.property && call.arguments.length > adm.argument) {
          // The flag was `admin: true` in an options object. `true` is the twin in `.admin` (or, for a call
          // only the business can make, the same call); `false` goes. Options built elsewhere: a person looks,
          // unless their type shows they carry no `admin`.
          // Through a cast: `{ …, admin: true } as never` is the same object, and the cast hid it from the type-check.
          const a = bare(call.arguments[adm.argument])
          const how = adm.adminOnly
            ? `The \`admin\` option went: \`${name}\` always goes as the business now.`
            : `The \`admin\` option went. Where these options set \`admin: true\`, call \`${adm.to}(…)\` without it; the plain \`${name}(…)\` is the public one.`
          if (ts.isObjectLiteralExpression(a)) {
            const props = [...a.properties]
            const k = props.findIndex((pr) => (ts.isPropertyAssignment(pr) || ts.isShorthandPropertyAssignment(pr)) && pr.name && pr.name.getText(sf) === adm.property)
            if (k >= 0) {
              const pr = props[k]
              const v = ts.isPropertyAssignment(pr) ? pr.initializer : null
              const isTrue = v && v.kind === ts.SyntaxKind.TrueKeyword
              const isFalse = v && (v.kind === ts.SyntaxKind.FalseKeyword || (ts.isIdentifier(v) && v.text === 'undefined') || ts.isVoidExpression(v))
              if (isTrue || isFalse) {
                if (k < props.length - 1) edits.push({ start: pr.getStart(sf), end: props[k + 1].getStart(sf), text: '' })
                else if (k > 0) edits.push({ start: props[k - 1].getEnd(), end: pr.getEnd(), text: '' })
                else edits.push({ start: pr.getStart(sf), end: pr.getEnd(), text: '' })
                if (isTrue && !adm.adminOnly && ts.isPropertyAccessExpression(node)) {
                  edits.push({ start: node.name.getStart(sf), end: node.name.getStart(sf), text: 'admin.' })
                  name = adm.to
                }
              } else if (adm.adminOnly && (ts.isShorthandPropertyAssignment(pr) || (v && simpleFlag(v)))) {
                // One route, the business's: the flag chose nothing that still exists, so it goes whatever it says.
                if (k < props.length - 1) edits.push({ start: pr.getStart(sf), end: props[k + 1].getStart(sf), text: '' })
                else if (k > 0) edits.push({ start: props[k - 1].getEnd(), end: pr.getEnd(), text: '' })
                else edits.push({ start: pr.getStart(sf), end: pr.getEnd(), text: '' })
              } else if (switchTo(node, adm, ts.isShorthandPropertyAssignment(pr) ? pr.name.getText(sf) : v && simpleFlag(v))) {
                // A flag from somewhere else (isAdmin): the namespace's switch picks the function at run time.
                if (k < props.length - 1) edits.push({ start: pr.getStart(sf), end: props[k + 1].getStart(sf), text: '' })
                else if (k > 0) edits.push({ start: props[k - 1].getEnd(), end: pr.getEnd(), text: '' })
                else edits.push({ start: pr.getStart(sf), end: pr.getEnd(), text: '' })
              } else if (!markedAt(lineOf(node))) {
                push('by-hand', node, name, { to: adm.to, note: how })
              }
            } else if (props.some((pr) => ts.isSpreadAssignment(pr) && carriesAdmin(pr.expression, adm.property)) && !markedAt(lineOf(node))) {
              push('by-hand', node, name, { to: adm.to, note: how })
            }
          } else if (!adm.adminOnly && carriesAdmin(a, adm.property) && !markedAt(lineOf(node))) {
            push('by-hand', node, name, { to: adm.to, note: how })
          }
        } else if (adm && !adm.property && call.arguments.length > adm.argument) {
          const args = call.arguments
          const a = args[adm.argument]
          const isTrue = a.kind === ts.SyntaxKind.TrueKeyword
          const isFalse = a.kind === ts.SyntaxKind.FalseKeyword || (ts.isIdentifier(a) && a.text === 'undefined') || ts.isVoidExpression(a)
          const dropArg = () => {
            const k = adm.argument
            dropped = k
            if (k === args.length - 1) edits.push({ start: k > 0 ? args[k - 1].getEnd() : a.getStart(sf), end: a.getEnd(), text: '' })
            else edits.push({ start: a.getStart(sf), end: args[k + 1].getStart(sf), text: '' })
          }
          if (isTrue && ts.isPropertyAccessExpression(node)) {
            dropArg()
            edits.push({ start: node.name.getStart(sf), end: node.name.getStart(sf), text: 'admin.' })
            name = adm.to
          } else if (isFalse) {
            dropArg()
          } else if (adm.argument === adm.of - 1 || args.length >= adm.of || (!ts.isObjectLiteralExpression(a) && /admin/i.test(a.getText(sf))) || isTrue) {
            // The flag is the last parameter (nothing else can be there), the call passes more than the new
            // function takes, or it reads like a flag. Otherwise it is already the new call's next argument.
            // A flag from somewhere else (isAdmin) moves into the namespace's switch; anything harder is a person's.
            if (switchTo(node, adm, simpleFlag(a))) dropArg()
            else push('by-hand', node, name, { to: adm.to, note: `The admin flag went. Where this is the admin call, use \`${adm.to}(…)\` without the flag; the plain \`${name}(…)\` is the public one.` })
          }
        }

        // SDK 3's arguments: only the thing's own id comes first, the rest is named in one object.
        const shape = call && idx.args.get(name)
        // Where the admin step left the call to a person (a flag it can't read), its arguments are theirs to move too.
        const adminLeft = work.slice(workBefore).filter((w) => w.kind === 'by-hand').pop()
        if (shape && adminLeft) adminLeft.note += ` Its arguments move too: write it as \`${shape.usage}\`.`
        else if (shape) reshape(call, node, name, shape, dropped, adm)
        else if (!call && idx.args.has(name)) heldCalls(node, name, idx.args.get(name))
        // The call's one object changed: a key renamed, an id that now comes first, a nested scope laid flat.
        const objectShape = call && idx.objects.get(name)
        if (objectShape && adminLeft) adminLeft.note += ` Its object changes too: write it as \`${objectShape.usage}\`.`
        else if (objectShape) reobject(call, node, name, objectShape, adm)

        if (!used.has(name)) used.set(name, lineOf(node))
        const key = name + '@' + node.getStart(sf)
        if (!seen.has(key)) {
          seen.add(key)
          // A call the type-check can't see: the SDK was cast to `any` on the way, or reached through a name declared `any`.
          if (call && p.length > 1 && hiddenFromTypes(node) && !markedAt(lineOf(node))) push('untyped', node, name, { via: hiddenVia(node), note: 'Reached through `any`, so the type-check can\'t check this call. Take the `any` away (import the SDK, or type the name), or check the call against docs/upgrading-to-3.md by hand and mark it `// sl-upgrade: ok`.' })
          // Or its arguments are cast away: the call is typed, and the cast tells the type-check not to look.
          else if (call && p.length > 1 && blindArgs(call) && !markedAt(lineOf(node))) push('untyped', node, name, { hidden: blindArgs(call), note: `The type-check can't check this call: ${blindArgs(call)}. Take the cast away and pass what the call takes, or check the call against docs/upgrading-to-3.md by hand and mark it \`// sl-upgrade: ok\`.` })
          if (idx.hold.has(name)) push('hold', node, name, { note: idx.hold.get(name).why })
          const gone = idx.removed.get(name)
          // A removed type that was "a list of X" is written out as `ListResult<X>` once the file is read (step 3).
          const listOf = gone && gone.what === 'type' ? /^ListResult<([A-Za-z0-9_]+)>$/.exec(gone.to || '') : null
          const goneSym = listOf && ts.isIdentifier(node) ? symbolOf(node) : null
          const asType = goneSym && imports.has(goneSym) && node.parent && ts.isTypeReferenceNode(node.parent) && node.parent.typeName === node
          if (asType && (listOf[1] === 'T') === !!(node.parent.typeArguments && node.parent.typeArguments.length === 1)) {
            listTypeRefs.set(goneSym, [...(listTypeRefs.get(goneSym) || []), { id: node, of: listOf[1], entry: gone }])
          } else if (gone) push('removed', node, name, { to: gone.to || null, note: gone.note || '' })
          const list = idx.lists.get(name)
          if (list) {
            const keys = call ? objectKeys(call) : new Set()
            const passes = (list.optionsRemoved || []).filter((o) => carries(keys, o))
            // A list that used to return everything: has this call been decided? It has when it says how many
            // it wants (`limit`), follows the pages (`cursor`, or it sits inside all() / each()), or is marked.
            const line = lineOf(node)
            const decided = !list.firstPageOnly ? null
              : keys.has('cursor') ? 'follows the pages'
              : keys.has('limit') ? 'says how many'
              : insideWalk(node) ? 'inside all() / each()'
              : markedAt(line) ? 'marked ok'
              : false
            // `any` hides the call from the type-check: it has to be gone through by hand, or the `any` removed.
            // So does a cast on what goes in or comes out, and options that can hold anything.
            const hidden = markedAt(line) ? null : hiddenFromTypes(node) ? 'typed `any`' : blindArgs(call) || looseOptions(call) || blindAnswer(call)
            const untyped = !!hidden
            push('list', node, name, { before: list.before, after: list.after, paged: !!list.paged, firstPageOnly: !!list.firstPageOnly, decided, untyped, hidden, passes, called: !!call, note: list.note || '' })
          }
          // A delete: its answer is { id, deleted: true } now. Only a place that reads the answer matters.
          const del = idx.deletes.get(name)
          if (del && call) {
            push('delete', node, name, { before: del.before, after: del.after, read: answerRead(call), marked: markedAt(lineOf(node)), note: del.note || '' })
          }
          // An option the API never read (`ignored` in the table): taken out where it is written, and said in the report.
          const ignored = new Set((idx.options.get(name) || []).filter((o) => o.ignored).map((o) => o.option))
          // Which of the two functions this is isn't settled: nothing is taken out.
          const eitherWay = call && ignored.size && (switched.has(node) || !!adminLeft)
          if (eitherWay) sharedOption(call, node, name)
          else if (call && ignored.size) {
            for (const arg of call.arguments) {
              const obj = bare(arg)
              if (!ts.isObjectLiteralExpression(obj)) continue
              const props = [...obj.properties]
              const goes = (pr) => !!pr && (ts.isPropertyAssignment(pr) || ts.isShorthandPropertyAssignment(pr)) && ignored.has(keyOf(pr))
              props.forEach((pr, k) => {
                if (!goes(pr)) return
                // With its own comma; the last one takes the comma before it, unless that key goes too.
                const comma = /^\s*,/.exec(text.slice(pr.getEnd(), pr.getEnd() + 200))
                const start = !comma && k > 0 && !goes(props[k - 1]) ? props[k - 1].getEnd() : pr.getFullStart()
                edits.push({ start, end: pr.getEnd() + (comma ? comma[0].length : 0), text: '' })
                const opt = idx.options.get(name).find((o) => o.option === keyOf(pr))
                push('dropped', pr, name, { option: opt.option, note: opt.note || '' })
              })
            }
          }
          for (const opt of idx.options.get(name) || []) {
            if (opt.ignored) {
              // Written out, it is taken out above. In options built somewhere else (or spread in), a person looks.
              const mayHold = (o) => carriesAdmin(o, opt.option) && !(checker.getTypeAtLocation(o).flags & ts.TypeFlags.Any)
              if (call && !markedAt(lineOf(node)) && call.arguments.some((a) => { const o = bare(a); return ts.isObjectLiteralExpression(o) ? o.properties.some((pr) => ts.isSpreadAssignment(pr) && mayHold(pr.expression)) : objectArg(o) !== false && mayHold(o) })) push('option-check', node, name, { option: opt.option, note: opt.note })
              continue
            }
            if (typeof opt.argument === 'number') {
              // An argument that went (an admin flag): drop it when it is the last one passed. Only a flag is
              // dropped: in SDK 3 another argument may stand in that place (`collection.list(options)`), and a
              // second run must leave it alone. A flag that is neither true nor false nor named like one is left
              // to the type-check, which refuses a boolean where the new call wants something else.
              const at = call && call.arguments[opt.argument]
              const isFlag = !!at && (at.kind === ts.SyntaxKind.TrueKeyword || at.kind === ts.SyntaxKind.FalseKeyword || (!ts.isObjectLiteralExpression(at) && /admin/i.test(at.getText(sf))))
              if (!isFlag) {
                // nothing to do here
              } else if (call.arguments.length === opt.argument + 1) {
                const arg = call.arguments[opt.argument]
                const from = opt.argument === 0 ? arg.getFullStart() : call.arguments[opt.argument - 1].getEnd()
                edits.push({ start: from, end: arg.getEnd(), text: '' })
              } else if (call && call.arguments.length > opt.argument + 1) {
                push('option', node, name, { option: opt.option, note: opt.note })
              }
            } else if (call && objectKeys(call).has(opt.option)) {
              push('option', node, name, { option: opt.option, note: opt.note })
            } else if (call && call.arguments.some((a) => !ts.isObjectLiteralExpression(a) && !ts.isStringLiteral(a) && !ts.isNumericLiteral(a) && a.kind !== ts.SyntaxKind.TrueKeyword && a.kind !== ts.SyntaxKind.FalseKeyword
              // An id or the admin flag is not an options object: `facets.list(collectionId)` passes no options.
              && !(ts.isIdentifier(a) && /(Id|Ids|^id|^admin|^isAdmin)$/.test(a.text)))) {
              // Options built somewhere else: can't see inside from here.
              push('option-check', node, name, { option: opt.option, note: opt.note })
            }
          }
        }
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)

  // A namespace that changed name (product → products): any use of the old one that the script couldn't
  // rename and the table doesn't name (passed as a value, say) still has to be found by someone.
  const goneHeads = new Map()
  for (const [from, to] of idx.renames) if (from.includes('.') && from.split('.')[0] !== to.split('.')[0]) goneHeads.set(from.split('.')[0], to.split('.')[0])
  for (const [sym, all] of refs) {
    const imp = imports.get(sym)
    if (!goneHeads.has(imp.imported)) continue
    const renamed = new Set((renameRefs.get(sym) || []).map((u) => u.id))
    for (const id of all) {
      if (renamed.has(id)) continue
      const line = lineOf(id)
      if (work.some((w) => w.line === line && (w.kind === 'removed' || w.kind === 'by-hand'))) continue
      push('by-hand', id, imp.imported, { to: goneHeads.get(imp.imported), note: `The \`${imp.imported}\` namespace is \`${goneHeads.get(imp.imported)}\` in SDK 3. This use isn't a plain call, so change it by hand.` })
    }
  }

  // 3. Imports whose uses were renamed: rename the import to match.
  const declared = (name) => {
    // Is `name` already something else in this file (a variable, a parameter, another import)?
    let clash = false
    const look = (n) => {
      if (clash) return
      if (ts.isIdentifier(n) && n.text === name) {
        const isMemberName = n.parent && ((ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)
          || ((ts.isPropertyAssignment(n.parent) || ts.isPropertySignature(n.parent) || ts.isPropertyDeclaration(n.parent) || ts.isMethodDeclaration(n.parent) || ts.isMethodSignature(n.parent)) && n.parent.name === n)
          || (ts.isBindingElement(n.parent) && n.parent.propertyName === n)
          || (ts.isJsxAttribute(n.parent) && n.parent.name === n)
          || ((ts.isImportSpecifier(n.parent) || ts.isExportSpecifier(n.parent)) && n.parent.propertyName === n))
        if (!isMemberName) {
          const sym = symbolOf(n)
          const imp = sym && imports.get(sym)
          if (!(imp && imp.imported === name && imp.local === name)) clash = true
        }
      }
      ts.forEachChild(n, look)
    }
    look(sf)
    return clash
  }

  const specEdits = new Map() // import declaration → { remove: Set<spec>, rename: Map<spec, text>, add: Set<text> }
  const planFor = (decl) => { if (!specEdits.has(decl)) specEdits.set(decl, { remove: new Set(), rename: new Map(), add: new Set() }); return specEdits.get(decl) }

  for (const [sym, uses] of renameRefs) {
    const imp = imports.get(sym)
    const to = uses[0].to
    const all = refs.get(sym) || []
    const everyUse = all.length === uses.length
    const already = [...imports.values()].find((i) => i.imported === to) // the new name is imported too
    const aliased = imp.local !== imp.imported

    if (aliased) {
      // import { product as p }: the uses keep their name; only what it points at changes.
      if (!everyUse) { for (const u of uses) push('by-hand', u.id, imp.imported, { to, note: `\`${imp.imported}\` is \`${to}\` in SDK 3, but \`${imp.local}\` is also used here for something \`${to}\` doesn't do the same way. Change the import by hand.` }); continue }
      planFor(imp.decl).rename.set(imp.spec, `${to} as ${imp.local}`)
      continue
    }

    let local = to
    if (already) local = already.local
    else if (declared(to)) {
      // `const products = await product.list()` is everywhere: the SDK's name can't also be `products` here.
      local = to + 'Api'
      if (declared(local)) { for (const u of uses) push('by-hand', u.id, imp.imported, { to, note: `\`${imp.imported}\` is \`${to}\` in SDK 3, but both \`${to}\` and \`${local}\` already mean something else in this file. Rename by hand.` }); continue }
    }
    for (const u of uses) edits.push({ start: u.id.getStart(sf), end: u.id.getEnd(), text: local })
    const plan = planFor(imp.decl)
    if (already) { if (everyUse) plan.remove.add(imp.spec) }
    else if (everyUse) plan.rename.set(imp.spec, local === to ? to : `${to} as ${local}`)
    else plan.add.add(local === to ? to : `${to} as ${local}`)
  }

  // A removed type that was only ever "a list of X" (`ContactListResponse`): each use is written out as
  // `ListResult<Contact>`, and the import brings in what that needs. Where the file uses the name some other
  // way too (hands it on, say), or one of the new names already means something else here, a person does it.
  // What this file calls an SDK name: one it imports already, or will once the edits planned so far are made.
  const willImport = (n) => {
    for (const i of imports.values()) if (i.imported === n) return i.local
    for (const plan of specEdits.values()) {
      for (const t of [...plan.rename.values(), ...plan.add]) { const [a, b] = t.replace(/^type /, '').split(' as '); if (a === n) return b || a }
    }
    return null
  }
  /** Is this import handed on from the file (`export { X }`)? */
  const handedOn = (sym) => sf.statements.some((st) => ts.isExportDeclaration(st) && !st.moduleSpecifier && st.exportClause && ts.isNamedExports(st.exportClause)
    && st.exportClause.elements.some((sp) => checker.getExportSpecifierLocalTargetSymbol(sp) === sym))
  for (const [sym, uses] of listTypeRefs) {
    const imp = imports.get(sym)
    const of = uses[0].of
    const byHand = () => { for (const u of uses) push('removed', u.id, imp.imported, { to: u.entry.to, note: u.entry.note || '' }) }
    if (handedOn(sym) || (refs.get(sym) || []).length !== uses.length) { byHand(); continue }
    const builtIn = /^(string|number|boolean|any|unknown|T)$/.test(of)
    const have = {}, toAdd = []
    let clash = false
    for (const n of builtIn ? ['ListResult'] : ['ListResult', of]) {
      const already = willImport(n)
      if (already) have[n] = already
      else if (declared(n)) clash = true
      else { have[n] = n; toAdd.push(n) }
    }
    if (clash) { byHand(); continue }
    // `Old<Row>` keeps its own type argument; `Old` gets the one the table names.
    for (const u of uses) edits.push({ start: u.id.getStart(sf), end: u.id.getEnd(), text: of === 'T' ? have.ListResult : `${have.ListResult}<${have[of] || of}>` })
    const plan = planFor(imp.decl)
    if (!toAdd.length) plan.remove.add(imp.spec)
    else { plan.rename.set(imp.spec, toAdd[0]); for (const n of toAdd.slice(1)) plan.add.add((imp.spec.isTypeOnly ? 'type ' : '') + n) }
  }

  // A removed name that is imported here and never used: the import goes, since there is nothing left to import.
  for (const [sym, imp] of imports) {
    if (!idx.removed.has(imp.imported) || (refs.get(sym) || []).length || handedOn(sym)) continue
    planFor(imp.decl).remove.add(imp.spec)
  }

  // A name that only changed name, imported here and only handed on (`export type { Old }`) or not used at all:
  // the import points at the new name under the old one, so nothing else in the file changes.
  for (const [sym, imp] of imports) {
    if (renameRefs.has(sym)) continue
    const to = idx.renames.get(imp.imported)
    if (!to || !/^[A-Za-z0-9_$]+$/.test(to)) continue
    if ([...imports.values()].some((i) => i !== imp && i.imported === to && i.local === imp.local)) continue
    planFor(imp.decl).rename.set(imp.spec, to === imp.local ? to : `${to} as ${imp.local}`)
  }

  // An import of a namespace that changed name but is never used here (the file reaches it through `SL.` or not at
  // all) would no longer type-check: point it at the new name, or drop it when the new name is imported already.
  for (const [sym, imp] of imports) {
    if (!goneHeads.has(imp.imported) || renameRefs.has(sym) || (refs.get(sym) || []).length) continue
    const to = goneHeads.get(imp.imported)
    const plan = planFor(imp.decl)
    if ([...imports.values()].some((i) => i.imported === to) || (imp.local === imp.imported && declared(to))) plan.remove.add(imp.spec)
    else plan.rename.set(imp.spec, imp.local === imp.imported ? to : `${to} as ${imp.local}`)
  }

  // `export { Old }` of a name imported from the SDK: when the import changes name, export the new one under the old,
  // so nothing that imports it from this file changes.
  for (const st of sf.statements) {
    if (!ts.isExportDeclaration(st) || st.moduleSpecifier || !st.exportClause || !ts.isNamedExports(st.exportClause)) continue
    for (const spec of st.exportClause.elements) {
      const target = checker.getExportSpecifierLocalTargetSymbol(spec)
      const imp = target && imports.get(target)
      const plan = imp && specEdits.get(imp.decl)
      if (!plan) continue
      let now = null
      if (plan.rename.has(imp.spec)) now = plan.rename.get(imp.spec).split(' as ').pop()
      else if (plan.remove.has(imp.spec)) { const to = idx.renames.get(imp.imported) || goneHeads.get(imp.imported); const other = [...imports.values()].find((i) => i.imported === to); now = other ? other.local : null }
      if (!now || now === imp.local) continue
      if (spec.propertyName) edits.push({ start: spec.propertyName.getStart(sf), end: spec.propertyName.getEnd(), text: now })
      else edits.push({ start: spec.name.getStart(sf), end: spec.name.getEnd(), text: `${now} as ${spec.name.text}` })
    }
  }

  // Each import is changed in place, name by name, so its layout stays as the author had it.
  for (const [decl, plan] of specEdits) {
    const nb = decl.importClause.namedBindings
    const els = [...nb.elements]
    const kept = els.filter((s) => !plan.remove.has(s))
    if (!kept.length && !plan.add.size) {
      // Nothing left to import from this line.
      if (decl.importClause.name) edits.push({ start: decl.importClause.name.getEnd(), end: nb.getEnd(), text: '' })
      else { let end = decl.getEnd(); if (text.slice(end, end + 2) === '\r\n') end += 2; else if (text[end] === '\n') end += 1; edits.push({ start: decl.getStart(sf), end, text: '' }) }
      continue
    }
    els.forEach((spec, i) => {
      if (plan.remove.has(spec)) {
        // With the comma that belongs to it: the one after, or for the last name the one before.
        if (i < els.length - 1) edits.push({ start: spec.getStart(sf), end: els[i + 1].getStart(sf), text: '' })
        else edits.push({ start: i > 0 ? els[i - 1].getEnd() : spec.getStart(sf), end: spec.getEnd(), text: '' })
      } else if (plan.rename.has(spec)) {
        edits.push({ start: spec.getStart(sf), end: spec.getEnd(), text: (spec.isTypeOnly ? 'type ' : '') + plan.rename.get(spec) })
      }
    })
    const names = new Set(kept.map((s) => (plan.rename.has(s) ? plan.rename.get(s) : s.getText(sf))))
    const extra = [...plan.add].filter((a) => !names.has(a))
    if (extra.length) { const last = kept[kept.length - 1]; edits.push({ start: last.getEnd(), end: last.getEnd(), text: ', ' + extra.join(', ') }) }
  }

  // 4. Things only a search can hint at.
  const hint = (re, name, note) => {
    let m
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
    while ((m = g.exec(text))) { const line = text.slice(0, m.index).split('\n').length; work.push({ kind: 'check', file: rel, line, name, note, ok: markedAt(line) }) }
  }
  // A code compared with something that isn't UPPER_SNAKE: 'segments.list.failed', 'notFound'.
  hint(/\b(?:errorCode|details\??\.error(?:Code)?)\s*(?:===|!==|==|!=)\s*['"`](?![A-Z0-9_]+['"`])[^'"`]+['"`]/, 'error codes',
    'Compares an error code with a dotted or camel-case string. Codes are UPPER_SNAKE in SDK 3 (`segments.list.failed` is `SEGMENTS_LIST_FAILED`); read it from `error.errorCode`.')
  hint(/\bdetails\??\.error(?:Code)?\b(?!\s*(?:===|!==|==|!=))/, 'error codes', 'Reads the code from `details`. Use `error.errorCode`.')
  // The SDK named as the global `SL`: in a build config that is this app's own build; in the app's source
  // it is a loader handing the SDK to OTHER apps' bundles, which is a different and bigger thing.
  const inSource = /^src\//.test(rel)
  // Written as a key and its value, or as a pair in a list (`['@proveanything/smartlinks', 'SL']`).
  hint(/['"]@proveanything\/smartlinks['"]\s*[:,]\s*['"]SL['"]/, 'shared dependencies', inSource
    ? 'This file gives the SDK to other apps\' bundles (a loader of its own). Once this app is on SDK 3, each app it embeds must still get the SDK IT was built for: SDK 2 (the host\'s `window.SL`) for a v7 manifest, SDK 3 for v8 or later. Use the host\'s `EmbeddedWidget` prop instead of a loader of your own (the doctor says the same); the host chooses per app. Until then this app should stay on SDK 2.'
    : 'The SDK\'s window global is written out here as `SL`. In a build for SDK 3 it is `SL3`: take the globals from `SHARED_DEPENDENCIES` so this can\'t drift.')
  hint(/Object\.assign\(\s*window\b[^)]*\)|\bwindow\.SL\s*=(?!=)|\(window as any\)\.SL\s*=(?!=)/, 'shared dependencies',
    'Puts things on `window` for other bundles. `window.SL` belongs to the page\'s host and is SDK 2: an app on SDK 3 must never put its own SDK there, or every older app on the page gets SDK 3 and breaks. If this is a loader for embedded apps, use the host\'s `EmbeddedWidget` prop instead.')
  hint(/\bwindow\.SL\b(?!3)/, 'shared dependencies', 'Reads `window.SL`, which stays SDK 2. A component built on SDK 3 gets the SDK from its import (or `window.SL3`).')

  finishReshapes()
  return { edits, work, used }
}

export function applyEdits(text, edits) {
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end)
  // New lines follow the file's own line ending, so a Windows file stays all CRLF.
  const crlf = text.includes('\r\n')
  const own = (t) => (crlf ? t.replace(/\r?\n/g, '\r\n') : t)
  let out = text
  let last = Infinity
  for (const e of sorted) {
    if (e.end > last) continue // overlapping: keep the later one in the file, skip this
    out = out.slice(0, e.start) + own(e.text) + out.slice(e.end)
    last = e.start
  }
  return out
}

// ── the whole app ────────────────────────────────────────────────────────────────────────────────

/**
 * Plan (and with `write: true`, make) the move.
 * Returns { table, files: [{ file, edits }], work: [...], manifest, packages, changed: [...paths] }.
 */
export function upgradeApp({ dir, major = '3', write = false, ts = null, from = null, types = true, project = null, sdkTypes = null } = {}) {
  const appDir = path.resolve(dir || process.cwd())
  const table = loadTable(major)
  // What an earlier run already made: the app's own record, or `from` when the caller knows better.
  const applied = from || readMarker(appDir)
  const idx = indexTable(table, applied)
  ts = ts || loadTypeScript(appDir)
  if (!ts) throw new Error('TypeScript was not found. Install it in the app (npm install -D typescript) and run again.')

  const files = sourceFiles(appDir)
  const program = ts.createProgram(files, {
    allowJs: true, checkJs: false, noResolve: true, noLib: true, skipLibCheck: true,
    jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext, types: [],
  })
  const checker = program.getTypeChecker()
  const local = { ...localSdkModules(ts, program, files), resolve: moduleResolver(appDir) }
  const appSdkFiles = [...local.modules.keys()].map((f) => path.basename(f).replace(/\.[^.]+$/, ''))
  const mentionsAppSdk = (text) => appSdkFiles.some((b) => text.includes('/' + b + "'") || text.includes('/' + b + '"'))

  const result = { table, dir: appDir, files: [], work: [], changed: [], manifest: null, packages: [], applied, skipped: table.changes.filter((c) => c.since && applied && compareVersions(applied, c.since) >= 0).length }
  const texts = new Map() // absolute file → its text after this step's edits
  const usedAt = new Map() // SDK name → the first place the app reaches it
  for (const file of files) {
    const sf = program.getSourceFile(file)
    if (!sf || !(/smartlinks|\bSL3?\b|errorCode/.test(sf.text) || mentionsAppSdk(sf.text))) continue
    const rel = path.relative(appDir, file).replace(/\\/g, '/')
    const { edits, work, used } = analyseFile(ts, checker, sf, idx, rel, local)
    result.work.push(...work)
    for (const [name, line] of used) if (!usedAt.has(name)) usedAt.set(name, { file: rel, line })
    if (edits.length) {
      result.files.push({ file: rel, edits: edits.length })
      texts.set(path.resolve(file), applyEdits(sf.text, edits))
      if (write) { fs.writeFileSync(file, texts.get(path.resolve(file))); result.changed.push(rel) }
    }
  }

  // The type-led step: with the changes above in place, type-check the app against the new SDK and mend what
  // the compiler says is old-shaped code reading a new-shaped answer (see upgrade-types.mjs).
  result.typed = { ran: false, why: 'not asked for', fixes: [], errorsLeft: null, left: [], project: null }
  if (types) {
    let typed
    try { typed = typedFixes({ ts, appDir, table, texts, project, applyEdits, sdkTypes }) }
    catch (e) { typed = { ran: false, why: `it stopped with "${e && e.message ? e.message : e}"`, fixes: [], changed: new Map(), errorsLeft: null, left: [], project: null } }
    result.typed = { ran: typed.ran, why: typed.why || null, fixes: typed.fixes, errorsLeft: typed.errorsLeft, left: typed.left, project: typed.project }
    for (const r of typed.refused || []) {
      const at = (texts.get(path.resolve(appDir, r.file)) ?? typed.changed.get(path.resolve(appDir, r.file)) ?? fs.readFileSync(path.join(appDir, r.file), 'utf8')).split('\n')
      if (/sl-upgrade:\s*ok\b/i.test((at[r.line - 1] || '') + (at[r.line - 2] || ''))) continue
      for (const option of r.options) result.work.push({ kind: 'option', file: r.file, line: r.line, name: r.name, option, note: 'This list has no such option. SDK 2\'s API ignored it; SDK 3\'s refuses the call (400). It arrives in an object built elsewhere or spread in, so the type-check says nothing: leave it out of that object, or filter with an option the list has.' })
    }
    for (const [file, text] of typed.changed) {
      const rel = path.relative(appDir, file).replace(/\\/g, '/')
      const n = typed.fixes.filter((x) => x.file === rel).length
      const had = result.files.find((x) => x.file === rel)
      if (had) had.edits += n
      else result.files.push({ file: rel, edits: n })
      if (write) { fs.writeFileSync(file, text); if (!result.changed.includes(rel)) result.changed.push(rel) }
    }
  }

  // The manifest says which shared-dependency contract the build is for.
  const contract = table.sharedDependencies
  for (const rel of ['public/app.manifest.json', 'app.manifest.json']) {
    const p = path.join(appDir, rel)
    if (!contract || !fs.existsSync(p)) continue
    const raw = fs.readFileSync(p, 'utf8')
    const m = /("sharedDependencies"\s*:\s*")([^"]+)(")/.exec(raw)
    if (!m) break
    result.manifest = { file: rel, from: m[2], to: contract.to }
    if (m[2] !== contract.to && write) { fs.writeFileSync(p, raw.replace(m[0], m[1] + contract.to + m[3])); result.changed.push(rel) }
    break
  }

  // `saveWith.method` in app.admin.json: the call that saves an app's answers, by name.
  for (const rel of ['public/app.admin.json', 'app.admin.json']) {
    const p = path.join(appDir, rel)
    if (!fs.existsSync(p)) continue
    const raw = fs.readFileSync(p, 'utf8')
    const { text, moved, gone } = moveSaveMethods(idx, raw, applied ? indexTable(table) : idx)
    const lineAt = (index) => raw.slice(0, index).split('\n').length
    for (const g of gone) result.work.push({ kind: 'removed', file: rel, line: lineAt(g.index), name: g.name, to: g.entry.to || null, note: `Named in \`saveWith.method\`. ${g.entry.note || ''}`.trim() })
    if (!moved.length) continue
    result.files.push({ file: rel, edits: moved.length })
    if (write) { fs.writeFileSync(p, text); result.changed.push(rel) }
  }

  // SDK calls written as text (a data type's `read` recipe in the manifest, for site builders; the app's AI
  // guide): no type-check sees them, so each one still written the SDK 2 way is listed (upgrade-text.mjs).
  const listText = (rel, raw, calls, marked = () => false) => {
    for (const c of calls) {
      const line = raw.slice(0, c.index).split('\n').length
      if (!marked(line)) result.work.push({ kind: 'untyped', file: rel, line, name: c.name, text: true, note: `Written as text, so no type-check sees it. ${c.note}` })
    }
  }
  const inText = textIndex(table, idx)
  const guides = new Set(['public/ai-guide.md'])
  for (const rel of ['public/app.manifest.json', 'app.manifest.json', 'public/app.admin.json', 'app.admin.json']) {
    const p = path.join(appDir, rel)
    if (!fs.existsSync(p)) continue
    const raw = fs.readFileSync(p, 'utf8')
    listText(rel, raw, callsToMoveInJson(inText, raw))
    const guide = /"aiGuide"\s*:\s*"([^"]+\.md)"/.exec(raw)
    if (guide && !/^[a-z]+:|\.\./i.test(guide[1])) guides.add(path.posix.join(path.posix.dirname(rel), guide[1].replace(/^\//, '')))
  }
  for (const rel of guides) {
    const p = path.join(appDir, rel)
    if (!fs.existsSync(p)) continue
    const raw = fs.readFileSync(p, 'utf8')
    const lines = raw.split('\n')
    const ok = (line) => /sl-upgrade:\s*ok\b/i.test((lines[line - 1] || '') + (lines[line - 2] || ''))
    listText(rel, raw, callsToMove(inText, raw), ok)
  }

  // Other SmartLinks packages that use the SDK must be versions built for this major.
  for (const name of ['@proveanything/smartlinks-utils-ui', '@proveanything/smartlinks-auth-ui']) {
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(appDir, 'node_modules', name, 'package.json'), 'utf8'))
      const range = { ...(pkg.dependencies || {}), ...(pkg.peerDependencies || {}) }['@proveanything/smartlinks']
      const rangeOk = !range || range === '*' || new RegExp(`(^|[^\\d.])${major}(\\.|\\b)`).test(range) || /^>=/.test(range.trim())
      // The table can also name the first version that calls the SDK this major's way (table.packages).
      const min = (table.packages || {})[name] || null
      const newEnough = !min || versionAtLeast(pkg.version, min)
      result.packages.push({ name, version: pkg.version, range: range || null, min, rangeOk, newEnough, ok: rangeOk && newEnough })
    } catch { /* not installed */ }
  }

  // Record what this run brought the app to, so the next run doesn't make a dated change twice.
  if (write) {
    // This package's version, or the newest change in its table where that is later (a table being
    // written for the next release is ahead of the version until it is published).
    let sdk = ownVersion()
    for (const c of table.changes) if (c.since && compareVersions(c.since, sdk) > 0) sdk = c.since
    if (applied && compareVersions(applied, sdk) > 0) sdk = applied
    const text = JSON.stringify({ about: 'Written by smartlinks-upgrade --write: the SDK version this app\'s code was last moved to. Keep it with the app.', sdk }, null, 2) + '\n'
    const p = path.join(appDir, MARKER)
    if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== text) fs.writeFileSync(p, text)
    result.marker = sdk
  }

  // The notes no script can act on: each is marked with whether it is about something this app uses, so the
  // report can leave out the ones about loyalty schemes in an app that has none. A note about a named call
  // applies when the app reaches that call (as the public function or the business's); a general one always does.
  const plain = (n) => n.replace(/\.admin(?=\.|$)/g, '')
  const reached = new Map([...usedAt].map(([n, at]) => [plain(n), at]))
  const isCall = (n) => /^[a-z][A-Za-z0-9]*(\.[A-Za-z0-9]+)+$/.test(n)
  const namespaces = new Set([...usedAt.keys()].map((n) => n.split('.')[0].toLowerCase()))
  const known = new Set(table.changes.flatMap((c) => [c.name, c.to]).filter((n) => typeof n === 'string' && isCall(n)).map((n) => n.split('.')[0].toLowerCase()))
  const allText = files.map((file) => { const sf = program.getSourceFile(file); return sf ? sf.text : '' }).join('\n')
  result.behaviour = idx.behaviour.map((b) => {
    if (!isCall(b.name)) return { ...b, applies: true }
    const at = reached.get(plain(b.name)) || null
    return { ...b, applies: !!at, at }
  })
  result.fields = idx.fields.map((f) => {
    // `Lot.selector`: about lots. Shown when the app reaches that part of the SDK and names the field somewhere.
    const [type, prop] = String(f.name).split('.')
    // The type's words that name a part of the SDK (`PublicContactUpsertRequest` → contact).
    const stems = (type.match(/[A-Z][a-z]+/g) || []).map((w) => w.toLowerCase()).filter((w) => [...known].some((ns) => ns.startsWith(w)))
    const part = stems.length ? stems.some((w) => [...namespaces].some((ns) => ns.startsWith(w))) : true
    const word = prop && /^[A-Za-z_$][\w$]*$/.test(prop) ? new RegExp('\\b' + prop + '\\b').test(allText) : true
    return { ...f, applies: part && word }
  })
  return result
}

/** True when version `v` is `min` or later (major.minor.patch; a pre-release counts as its release). */
function versionAtLeast(v, min) {
  const parts = (x) => String(x).split('-')[0].split('.').map((n) => Number(n) || 0)
  const a = parts(v), b = parts(min)
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0)
  return true
}

// ── the passes ───────────────────────────────────────────────────────────────────────────────────

const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

/**
 * The move as a series of passes, in the order to do them. Each has the places still to change (`left`)
 * and what decides it is finished (`judge`): this script, run again, or the app's own type-check.
 * A pass the script judges is done when `left` is empty; do them in order, one at a time.
 *
 *   automatic  the renames and dropped arguments the script makes itself (--write)
 *   replace    calls that no longer exist, and options that went: each needs a decision
 *   lists      every list returns { items, nextCursor, count? } and takes the standard words: the
 *              type-check finds what is left (the script lists the calls, and judges the options)
 *   pages      a list that used to return everything now returns one page: all of them, or a page?
 *   errors     error codes compared as text, and the SDK read from window: found by search
 *   deletes    a delete whose answer is read: it is { id, deleted: true } now
 *   untyped    calls the type-check can't see: reached through `any`, or written as text in the manifest
 */
export function passesOf(result, { write = false } = {}) {
  const of = (kind) => result.work.filter((w) => w.kind === kind)
  const edits = result.files.reduce((n, f) => n + f.edits, 0)
  const manifestChange = !!(result.manifest && result.manifest.from !== result.manifest.to)
  const lists = of('list')
  const seen = new Set()
  const checks = of('check').filter((w) => { const k = w.file + ':' + w.line + w.note; if (seen.has(k)) return false; seen.add(k); return true })
  const pages = lists.filter((w) => w.firstPageOnly)
  return [
    {
      id: 'automatic', title: 'Automatic changes', judge: 'script',
      // After --write they are made: nothing is left unless the files could not be written.
      left: write ? [] : [...result.files.map((f) => ({ file: f.file, edits: f.edits })), ...(manifestChange ? [{ file: result.manifest.file, edits: 1 }] : [])],
      total: edits + (manifestChange ? 1 : 0),
      how: 'Run `npx smartlinks-upgrade --write`.',
    },
    {
      id: 'replace', title: 'Calls to replace and options that went', judge: 'script',
      left: [...of('removed'), ...of('by-hand'), ...of('option'), ...of('option-check')],
      how: 'Each is a call that no longer exists, or an option a call no longer takes. Replace it as the note says.',
    },
    {
      id: 'lists', title: 'Lists: the new result and the standard words', judge: 'type-check',
      // The script can see an option that is gone; whether `.items` is read is the type-check\'s to say.
      left: lists.filter((w) => w.passes.length || w.untyped),
      all: lists,
      how: 'Read each list from `.items` (a total from `.count`, more from `.nextCursor`), page with `cursor`, and use `q`, `orderBy`, a date range and `expand`. Done when the app type-checks, no call here passes an option that is gone, and none is hidden from the type-check by `any`.',
    },
    {
      id: 'pages', title: 'One page, or all of them', judge: 'script',
      left: pages.filter((w) => w.decided === false),
      decided: pages.filter((w) => w.decided),
      how: 'Each of these returned everything in SDK 2 and returns 50 now. Where the app needs every item (it filters, counts, looks one up, fills a picker): `all((cursor) => theList(…, { limit: 200, cursor }))`. Where it shows a page: pass `limit` (and `cursor` for the next). Where the first 50 really is all that is wanted, or the options come from elsewhere: put `// sl-upgrade: ok <why>` on the line above.',
    },
    {
      id: 'errors', title: 'Error codes and the SDK global', judge: 'script',
      left: checks.filter((w) => !w.ok),
      how: 'Found by search, so read each one. Where the code is right as it is, put `// sl-upgrade: ok <why>` on the line above.',
    },
    {
      id: 'deletes', title: 'Deletes: one answer', judge: 'script',
      // Only a place that reads the answer has anything to change.
      left: of('delete').filter((w) => w.read && !w.marked),
      all: of('delete'),
      how: 'Every function that deletes a thing answers `{ id, deleted: true }` now, where it answered the record, `{ success: true }`, `{ ok: true }` or nothing. Each place below reads the answer: change what it reads (a delete that comes back has worked; one that fails throws). Where the place is right as it is, put `// sl-upgrade: ok <why>` on the line above.',
    },
    {
      id: 'untyped', title: 'Calls the type-check can\'t see', judge: 'script',
      left: of('untyped'),
      how: 'The type-check is what finds a call still written the SDK 2 way. These calls reach the SDK through `any`, or cast their arguments away (`{ … } as never`), so it can\'t: take the `any` or the cast away, or check each by hand and mark it `// sl-upgrade: ok <why>`. One written as text (in the manifest, app.admin.json or the AI guide) is listed until it is written the SDK 3 way. (SDK 3 also refuses an SDK 2-shaped call at run time with `SdkArgumentsError`.)',
    },
  ]
}

/** Is there anything left in the passes this script judges (all of them, or just `only`)? */
export function leftToDo(result, { write = false, only = null } = {}) {
  return passesOf(result, { write }).filter((p) => (only ? p.id === only : true)).reduce((n, p) => n + p.left.length, 0)
}

// ── the report ───────────────────────────────────────────────────────────────────────────────────

/** The plan as Markdown: the passes, then each pass's places, file by file. */
export function formatReport(result, { write = false, only = null } = {}) {
  const { table, work } = result
  const out = []
  const major = table.sdk.to
  const passes = passesOf(result, { write })
  const pass = (id) => passes.find((p) => p.id === id)
  const show = (id) => !only || only === id
  const where = (w) => `\`${w.file}:${w.line}\``
  const of = (kind) => work.filter((w) => w.kind === kind)

  out.push(`# Moving to SDK ${major}`, '')

  if (!only) {
    out.push('## The passes', '',
      'Do them in this order, one at a time. A pass is finished when its check passes, not before:',
      'run `npx smartlinks-upgrade --check <pass>` (it exits 0 when nothing is left), or the type-check where it says so.', '',
      '| | Pass | Left | Finished when |', '|---|---|---|---|')
    const done = { script: 'nothing is left here', 'type-check': 'the app type-checks, and nothing is left here' }
    passes.forEach((p, i) => {
      const gone = p.id === 'lists' ? p.left.filter((w) => w.passes.length).length : 0
      const hidden = p.id === 'lists' ? p.left.filter((w) => w.untyped).length : 0
      const left = p.id === 'lists' ? (p.left.length ? `${p.left.length} left of ${plural(p.all.length, 'list call')}${gone ? `: ${gone} passing an option that is gone` : ''}${hidden ? `${gone ? ',' : ':'} ${hidden} the type-check can't see` : ''}` : `0 left of ${plural(p.all.length, 'list call')} (the type-check sees each)`)
        : p.id === 'pages' ? `${p.left.length} to decide${p.decided.length ? `, ${p.decided.length} decided` : ''}`
        : p.id === 'deletes' ? `${p.left.length} to change, of ${plural(p.all.length, 'delete')}`
        : p.id === 'automatic' ? (write ? 'done' : plural(p.total, 'edit')) : String(p.left.length)
      out.push(`| ${i + 1} | **${p.title}** (\`${p.id}\`) | ${left} | ${done[p.judge]} |`)
    })
    out.push('', 'Then build, run the SDK doctor and the app\'s own tests, and say which screens changed. Never release: the owner does.', '')
  }

  const hold = of('hold')
  if (hold.length && !only) {
    out.push('## Leave these as they are', '', hold[0].note, '')
    for (const w of hold) out.push(`- ${where(w)} \`${w.name}\``)
    out.push('')
  }

  const bad = result.packages.filter((p) => !p.ok)
  if (bad.length && !only) {
    out.push('## Packages to update first', '')
    for (const p of bad) {
      if (p.rangeOk === false) out.push(`- \`${p.name}\` ${p.version} is built for SDK \`${p.range}\`. Install a version built for SDK ${major}, or it will read the old shapes.`)
      else out.push(`- \`${p.name}\` ${p.version} is older than ${p.min}, the first built for SDK ${major}. Install ${p.min} or later: an older one calls the SDK the SDK 2 way, so its calls fail on SDK ${major}.`)
    }
    out.push('')
  }

  if (show('automatic')) {
    const p = pass('automatic')
    const manifestChange = result.manifest && result.manifest.from !== result.manifest.to
    out.push(`## 1. ${p.title}`, '', write ? 'Made by the script:' : p.how, '')
    if (!p.total) out.push('Nothing mechanical to change.', '')
    for (const f of result.files) out.push(`- \`${f.file}\`: ${plural(f.edits, 'edit')} (renamed calls, moved arguments, imports, answers read the new way)`)
    if (manifestChange) out.push(`- \`${result.manifest.file}\`: \`sharedDependencies\` ${result.manifest.from} → ${result.manifest.to}`)
    if (p.total) out.push('')
    const dropped = of('dropped')
    if (dropped.length) {
      out.push('Options the API never read, taken out (the call does what it did before):', '')
      for (const w of dropped) out.push(`- ${where(w)} \`${w.name}\` \`${w.option}\`. ${w.note}`)
      out.push('')
    }
    // The type-led step: what it mended, or why it could not run.
    const typed = result.typed
    if (typed && typed.ran) {
      if (typed.fixes.length) {
        out.push(`Of these, ${plural(typed.fixes.length, 'place')} ${typed.fixes.length === 1 ? 'was' : 'were'} found by type-checking the app against SDK ${major} (\`${typed.project}\`): old-shaped code reading a new-shaped answer.`, '')
        for (const x of typed.fixes) out.push(`- \`${x.file}:${x.line}\` ${x.what}`)
        out.push('')
      }
      if (typed.errorsLeft != null) out.push(typed.errorsLeft ? `With these changes the type-check (\`${typed.project}\`) has ${plural(typed.errorsLeft, 'error')} left: each is a place for the passes below.` : `With these changes the app type-checks (\`${typed.project}\`).`, '')
    } else if (typed && typed.why && typed.why !== 'not asked for') {
      out.push(`The type-led fixes (a list read from \`.items\`, a field that changed name) did not run: ${typed.why}. Install SDK ${major} and the app's packages, then run this again.`, '')
    }
  }

  if (show('replace')) {
    const p = pass('replace')
    out.push(`## 2. ${p.title} (${p.left.length} left)`, '')
    if (!p.left.length) out.push('Nothing left.', '')
    else {
      out.push(p.how, '')
      for (const w of [...of('removed'), ...of('by-hand')]) out.push(`- ${where(w)} \`${w.name}\`${w.to ? ` → \`${w.to}\`` : ''}. ${w.note}`)
      for (const w of [...of('option'), ...of('option-check')]) out.push(`- ${where(w)} \`${w.name}\` ${w.kind === 'option' ? 'passes' : 'may pass'} \`${w.option}\`. ${w.note}`)
      out.push('')
    }
  }

  if (show('lists')) {
    const p = pass('lists')
    out.push(`## 3. ${p.title} (${plural(p.all.length, 'call')})`, '')
    if (!p.all.length) out.push('This app calls no list that changed.', '')
    else {
      out.push('Each of these now returns `{ items, nextCursor, count? }`. At each place: read the list from `.items`,',
        'a total from `.count`, "is there more" from `.nextCursor !== null`, and page with `cursor`, not `offset` or `page`.',
        'Search is `q`, sorting is `orderBy: [{ field: \'asc\' | \'desc\' }]`, a date field takes `{ gte, lte }`, related things are `expand`.', '',
        `**Finished when the app type-checks** (\`${tscCommand(result)}\`), no call below still passes an option that is gone,`,
        'and none is marked **hidden from the type-check**. A call is hidden when it is reached through `any`',
        '(`(SL as any).batch.list(…)`, `const res: any = await …`), when what goes in or comes out is cast away',
        '(`{ … } as never`, `(await x.list(…)) as unknown as Row[]`, `(res as any).data`), or when its options can hold anything',
        '(a `Record<string, any>`). Such a call compiles whatever it passes and whatever it does with the answer, so the type-check',
        'passes without having looked at it. Take the cast or the `any` away (best: the type-check then does the work), or go',
        'through the call and put `// sl-upgrade: ok <why>` on the line above.',
        'In a JavaScript app there is no type-check to lean on: go through every call below.', '')
      const byFile = new Map()
      for (const w of p.all) byFile.set(w.file, [...(byFile.get(w.file) || []), w])
      for (const [file, items] of byFile) {
        out.push(`### \`${file}\``, '')
        for (const w of items) {
          const bits = [`was \`${w.before}\``]
          if (w.passes.length) bits.push(`**passes ${w.passes.map((o) => '`' + o + '`').join(', ')}**, which is gone`)
          if (w.untyped) bits.push(`**hidden from the type-check** (${w.hidden || 'typed `any`'})`)
          if (w.firstPageOnly) bits.push('**used to return everything**, now one page (pass 4)')
          if (!w.paged) bits.push('always returned whole (no `limit` or `cursor`)')
          if (!w.called) bits.push('passed as a value, not called here: follow it to where the result is read')
          if (w.note) bits.push(w.note)
          out.push(`- line ${w.line} \`${w.name}\`: ${bits.join('; ')}`)
        }
        out.push('')
      }
    }
  }

  if (show('pages')) {
    const p = pass('pages')
    out.push(`## 4. ${p.title} (${p.left.length} to decide${p.decided.length ? `, ${p.decided.length} decided` : ''})`, '')
    if (!p.left.length && !p.decided.length) out.push('This app calls no list that used to return everything.', '')
    else {
      out.push(p.how, '',
        'This is the change that breaks an app quietly: code that reads `.items` compiles and runs, and is wrong once there are more than 50.', '')
      for (const w of p.left) out.push(`- ${where(w)} \`${w.name}\`${w.called ? '' : ' (passed as a value, not called here)'}`)
      if (p.left.length) out.push('')
      if (p.decided.length) {
        out.push('Decided:', '')
        for (const w of p.decided) out.push(`- ${where(w)} \`${w.name}\`: ${w.decided}`)
        out.push('')
      }
    }
  }

  if (show('errors')) {
    const p = pass('errors')
    out.push(`## 5. ${p.title} (${p.left.length} left)`, '')
    if (!p.left.length) out.push('Nothing left.', '')
    else { out.push(p.how, ''); for (const w of p.left) out.push(`- ${where(w)} ${w.note}`); out.push('') }
  }

  if (show('deletes')) {
    const p = pass('deletes')
    out.push(`## 6. ${p.title} (${p.left.length} to change, of ${plural(p.all.length, 'delete')})`, '')
    if (!p.all.length) out.push('This app deletes nothing through the SDK.', '')
    else if (!p.left.length) out.push('No delete here reads its answer where it is made: nothing to change.', '')
    else {
      out.push(p.how, '')
      for (const w of p.left) out.push(`- ${where(w)} \`${w.name}\`: was \`${w.before}\`, now \`${w.after}\`.${w.note ? ' ' + w.note : ''}`)
      out.push('')
    }
  }

  if (show('untyped')) {
    const p = pass('untyped')
    out.push(`## 7. ${p.title} (${p.left.length} left)`, '')
    if (!p.left.length) out.push('No SDK call here is reached through `any` or has its arguments cast away. (A list whose answer or options are hidden is in pass 3.)', '')
    else {
      out.push(p.how, '')
      // Calls made through one name that was set with a cast: the cast is the one thing to change.
      const byName = new Map()
      for (const w of p.left) if (w.via) { const k = `${w.via.file}:${w.via.line}:${w.via.name}`; byName.set(k, [...(byName.get(k) || []), w]) }
      for (const ws of byName.values()) {
        const v = ws[0].via
        const some = ws.slice(0, 6).map((w) => `\`${w.name}\` (${w.file}:${w.line})`).join(', ')
        out.push(`- ${plural(ws.length, 'call')} ${ws.length === 1 ? 'goes' : 'go'} through \`${v.name}\`, set with a cast to \`any\` at ${v.file}:${v.line}: ${some}${ws.length > 6 ? `, and ${ws.length - 6} more` : ''}. Take the cast away there and the type-check sees ${ws.length === 1 ? 'it' : 'them all'}.`)
      }
      for (const w of p.left) if (!w.via) out.push(`- ${where(w)} \`${w.name}\`${w.text ? ' ' + w.note : w.hidden ? `: ${w.hidden}` : ''}`)
      out.push('')
    }
  }

  if (!only) {
    out.push('## What no script can see', '')
    const notes = result.behaviour.filter((b) => b.applies !== false)
    const fields = result.fields.filter((f) => f.applies !== false)
    const leftOut = result.behaviour.length + result.fields.length - notes.length - fields.length
    out.push('Read each of these: nothing above checks them.', '')
    for (const b of notes) out.push(`- **${b.name}${b.at ? ` (${b.at.file}:${b.at.line})` : ''}.** ${b.note}`)
    for (const f of fields) out.push(`- **\`${f.name}\`** (a field).${f.to ? ` Use \`${f.to}\`.` : ''} ${f.note}`)
    if (leftOut) out.push('', `${plural(leftOut, 'more note')} left out: ${leftOut === 1 ? 'it is' : 'they are'} about calls and fields this app does not use.`)
    out.push('', `Everything above is explained in \`docs/${path.basename(table.guide)}\` in this package.`, '')
  }
  return out.join('\n')
}

/** The type-check to run in this app: the tsconfig the script itself used, else the one a Vite app keeps its code under. */
export function tscCommand(result) {
  const project = (result.typed && result.typed.project) || (result.dir && fs.existsSync(path.join(result.dir, 'tsconfig.app.json')) ? 'tsconfig.app.json' : null)
  return project && project !== 'tsconfig.json' ? `npx tsc --noEmit -p ${path.basename(project)}` : 'npx tsc --noEmit'
}

/** One line for a log. */
export function summary(result, { write = false } = {}) {
  const n = (k) => result.work.filter((w) => w.kind === k).length
  const passes = passesOf(result, { write })
  const left = (id) => passes.find((p) => p.id === id).left.length
  return `${plural(result.files.reduce((a, f) => a + f.edits, 0), 'mechanical edit')} in ${plural(result.files.length, 'file')}; `
    + `left to do: ${plural(left('replace'), 'call or option', 'calls or options')} to replace, ${plural(left('lists'), 'list call')} of ${n('list')} to go through, `
    + `${plural(left('pages'), 'list')} to decide (one page or all), ${plural(left('errors'), 'check')}, ${plural(left('deletes'), 'delete answer')} to change, ${plural(left('untyped'), 'untyped call')} to check`
    + (n('hold') ? `; ${plural(n('hold'), 'call')} to leave alone` : '')
}
