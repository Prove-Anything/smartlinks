#!/usr/bin/env node
// =============================================================================
// sdk-index — the SDK as a tree an agent can hold: docs/reference/index.md (one line per namespace, a few KB)
// and one page per namespace (its functions, and the types they use, each type written on exactly one page).
// Generated from the source; `npm test` checks the pages are current and under their size limits.
//
//   node scripts/sdk-index.mjs           write docs/reference/
//   node scripts/sdk-index.mjs --check   exit 1 if docs/reference/ is out of date
// =============================================================================
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { readSurface, reach } from './lib/surface.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const OUT = join(ROOT, 'docs', 'reference')

/** Size limits in bytes: the index must stay small enough to read whole; no page may grow past its limit. */
export const LIMITS = { index: 20 * 1024, page: 64 * 1024, shared: 64 * 1024 }

const first = (doc) => {
  // "e.g." and "i.e." don't end a sentence.
  const text = (doc || '').replace(/\s+/g, ' ').trim().replace(/\b(e\.g|i\.e|etc|vs)\.(?=\s+\S)/g, '$1\u0001')
  const m = /^(.{0,220}?[.!?])(\s|$)/.exec(text)
  return (m ? m[1] : text.slice(0, 220)).replace(/\u0001/g, '.')
}
/** A function's description for its line: the whole opening paragraph (what it does, what it answers when
 *  nothing is there, who may call it), not just its first sentence. Stops at a blank line, an @tag or a code block. */
const para = (doc, max = 420) => {
  const text = (doc || '').replace(/\r\n?/g, '\n').split(/\n\s*\n|\n\s*@|\n\s*```/)[0].replace(/\s+/g, ' ').trim()
  if (text.length <= max) return text
  const cut = text.slice(0, max), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(': '))
  return end > 120 ? cut.slice(0, end + 1) : first(text)
}
const flat = (s) => s.replace(/\s+/g, ' ').replace(/\(\s/g, '(').replace(/\s\)/g, ')').trim()

/** { 'index.md': text, '<ns>.md': text, … } */
export function buildPages(surface) {
  const { functions, types, namespaces, topFunctions, classes = [], ts } = surface
  const printer = ts.createPrinter({ removeComments: false })
  // A field's comment is kept as one line (its first sentence): what the field means, without the page growing much.
  const brief = (code) => code.replace(/\r\n?/g, '\n')
    .replace(/^[ \t]*\/\/[^\n]*\n/gm, '')
    .replace(/([ \t]*)\/\*\*([\s\S]*?)\*\/[ \t]*\n/g, (_, ind, body) => { const t = first(body.replace(/^\s*\*\s?/gm, ' ').split(/\n\s*@/)[0]).slice(0, 160); return t ? `${ind}/** ${t} */\n` : '' })
    .replace(/\/\*(?!\*)[\s\S]*?\*\/\s*/g, '')
  const signature = (d) => {
    const src = d.getSourceFile().text
    const start = d.name ? d.name.getStart() : d.getStart()
    return flat(src.slice(start, d.body ? d.body.getStart() : d.end).replace(/;\s*$/, ''))
  }
  const sigsOf = (f) => (f.decls.length > 1 ? f.decls.slice(0, -1) : f.decls).map(signature)

  const top = [...new Set(functions.map((f) => f.path.split('.')[0]))].sort()
  const fnsOf = (ns) => functions.filter((f) => f.path === ns || f.path.startsWith(ns + '.'))
  // Where each type is written: on its one namespace's page, or on shared-types.md if several use it.
  const usedBy = new Map()
  for (const ns of top) for (const t of reach(types, fnsOf(ns).flatMap((f) => [...f.refs]))) usedBy.set(t, [...(usedBy.get(t) || []), ns])
  for (const t of reach(types, topFunctions.flatMap((f) => [...(f.refs || [])]))) usedBy.set(t, [...(usedBy.get(t) || []), '_setup'])
  const home = (t) => { const u = usedBy.get(t) || []; return u.length === 1 ? u[0] : 'shared-types' }
  const typeBlock = (name) => {
    const t = types.get(name)
    const body = t.decls.map((d) => brief(printer.printNode(ts.EmitHint.Unspecified, d, d.getSourceFile())).replace(/^\s*\/\*\*[^\n]*\*\/\n/, '').replace(/^export (declare )?/, '')).join('\n')
    const doc = first(t.doc)
    return `### ${name}\n${doc ? doc + '\n' : ''}\n\`\`\`ts\n${body}\n\`\`\`\n`
  }
  const typesFor = (page) => [...types.keys()].filter((n) => usedBy.has(n) && home(n) === page).sort()
  // The shared types fill two pages, split by first letter, so a new type never moves another one:
  // A and B (the app manifest's types are most of them) on shared-types.md, C to Z on shared-types-2.md.
  const sharedPage = (n) => (n.toUpperCase() < 'C' ? 'shared-types.md' : 'shared-types-2.md')
  const link = (n) => (home(n) === 'shared-types' ? `[${n}](${sharedPage(n)}#${n.toLowerCase()})` : n)

  // The guides that explain each namespace (docs/guides.json), linked from its page.
  const guidesFor = new Map()
  try {
    for (const g of JSON.parse(readFileSync(join(ROOT, 'docs', 'guides.json'), 'utf8')).groups)
      for (const x of g.guides) for (const n of x.namespaces || []) guidesFor.set(n, [...(guidesFor.get(n) || []), x.file])
  } catch { /* no catalogue: no guide links */ }
  const guideLinks = (ns) => (guidesFor.get(ns) || []).map((g) => ` · Guide: [${g.replace(/\.md$/, '')}](../${g})`).join('')
  const pages = {}
  const header = (title) => `<!-- Generated by scripts/sdk-index.mjs from the SDK source. Do not edit: run \`npm run docs:reference\`. -->\n# ${title}\n\n`
  for (const ns of top) {
    const fns = fnsOf(ns)
    const groups = [...new Set(fns.map((f) => f.ns))]
    let out = header(ns) + (first(namespaces.get(ns)?.doc) ? first(namespaces.get(ns).doc) + '\n\n' : '')
    out += `[All namespaces](index.md) · [Shared types](shared-types.md) · [Rules](../conventions.md)${guideLinks(ns)}\n\n## Functions\n\n`
    for (const g of groups) {
      if (groups.length > 1) out += `### ${g}\n\n${g !== ns && first(namespaces.get(g)?.doc) ? first(namespaces.get(g).doc) + '\n\n' : ''}`
      for (const f of fns.filter((x) => x.ns === g)) {
        out += `- \`${f.path}\`${para(f.doc) ? `: ${para(f.doc)}` : ''}\n`
        for (const s of sigsOf(f)) out += `  \`${s}\`\n`
        // The shared types a function uses, and those its page's own types are made of (ContactResponse = Contact).
        const shared = [...new Set([...f.refs].flatMap((r) => (home(r) === 'shared-types' ? [r] : [...(types.get(r)?.refs || [])].filter((x) => home(x) === 'shared-types'))))]
        if (shared.length) out += `  Uses ${shared.map(link).join(', ')}.\n`
      }
      out += '\n'
    }
    const own = typesFor(ns)
    const typesText = own.map(typeBlock).join('\n')
    // A namespace too big for one page keeps its functions here and its own types on a second page, so each can be read whole.
    if (own.length && Buffer.byteLength(out + typesText) > LIMITS.page - 512) {
      out += `## Types\n\nThis namespace's own types are on [${ns}-types.md](${ns}-types.md).\n`
      pages[`${ns}-types.md`] = header(`${ns}: types`) + `The types only [${ns}](${ns}.md) uses. [All namespaces](index.md) · [Shared types](shared-types.md)\n\n` + typesText
    } else if (own.length) out += `## Types\n\n${typesText}`
    pages[`${ns}.md`] = out
  }
  {
    let out = header('Setup and top-level functions') + `[All namespaces](index.md)\n\n## Functions\n\n`
    for (const f of topFunctions.sort((a, b) => (a.path < b.path ? -1 : 1))) {
      out += `- \`${f.path}\`${first(f.doc) ? `: ${first(f.doc)}` : ''}\n`
      for (const s of (f.decls.length > 1 ? f.decls.slice(0, -1) : f.decls).map(signature)) out += `  \`${s}\`\n`
    }
    const own = typesFor('_setup')
    if (own.length) out += `\n## Types\n\n${own.map(typeBlock).join('\n')}`
    pages['_setup.md'] = out
  }
  {
    // The errors the SDK throws: every exported class that extends Error, with its members.
    const errs = classes.filter((c) => c.extends === 'Error' || /Error$/.test(c.extends)).sort((a, b) => (a.name === 'SmartlinksApiError' ? -1 : b.name === 'SmartlinksApiError' ? 1 : a.name < b.name ? -1 : 1))
    const whole = (doc) => (doc || '').replace(/\r\n?/g, '\n').trim()
    let out = header('Errors the SDK throws') +
      `[All namespaces](index.md) · [Rules](../conventions.md) · Guide: [errors](../errors.md)\n\n` +
      `Each class is exported from the package root (\`import { SmartlinksApiError } from '@proveanything/smartlinks'\`). ` +
      `A failed API call throws \`SmartlinksApiError\`; the others are thrown by the SDK itself. ` +
      `(The \`errors\` namespace is something else: [errors.admin.report](errors.md) sends an app's own error to the log.)\n\n`
    for (const c of errs) {
      out += `## ${c.name}\n\n${whole(c.doc) ? whole(c.doc) + '\n\n' : ''}`
      for (const m of c.members) out += `- \`${m.sig}\`${first(m.doc) ? `: ${first(m.doc)}` : ''}\n`
      out += '\n'
    }
    pages['_errors.md'] = out
  }
  const sharedOn = (page) => typesFor('shared-types').filter((n) => sharedPage(n) === page).map(typeBlock).join('\n')
  pages['shared-types.md'] = header('Shared types, A to B') + `Types used by more than one namespace, names starting A or B. C to Z are on [shared-types-2.md](shared-types-2.md). [All namespaces](index.md)\n\n` + sharedOn('shared-types.md')
  pages['shared-types-2.md'] = header('Shared types, C to Z') + `Types used by more than one namespace, names starting C to Z. A and B are on [shared-types.md](shared-types.md). [All namespaces](index.md)\n\n` + sharedOn('shared-types-2.md')

  let index = header('SmartLinks SDK reference') +
    `The whole SDK, one line per namespace. Open a namespace's page for its functions and the types they use; ` +
    `types used by several namespaces are on [shared-types.md](shared-types.md) (names A to B) and [shared-types-2.md](shared-types-2.md) (C to Z), a big namespace keeps its own types on a second page its page links to (\`ai-types.md\`), set-up calls and the list helpers \`each\` and \`all\` on [_setup.md](_setup.md), ` +
    `the errors a call throws on [_errors.md](_errors.md). ` +
    `How every call is shaped (names, verbs, arguments, admin and public): [conventions.md](../conventions.md). ` +
    `Guides by task: [guides.md](../guides.md).\n\n` +
    `**Who may call:** a call with \`.admin\` in its name needs an admin sign-in. Every other call is one a visitor or a signed-in person may make.\n\n`
  for (const ns of top) {
    const fns = fnsOf(ns)
    const doc = first(namespaces.get(ns)?.doc)
    const names = [...new Set(fns.map((f) => f.path.slice(ns.length + 1)))]
    index += `- [${ns}](${ns}.md)${doc ? `: ${doc}` : ''} (${fns.length}) ${names.slice(0, 12).join(', ')}${names.length > 12 ? ', …' : ''}\n`
  }
  pages['index.md'] = index
  // Always LF: doc comments carry the source files' own line endings.
  for (const p of Object.keys(pages)) pages[p] = pages[p].replace(/\r\n?/g, '\n')
  return pages
}

/** What has no description: every function, namespace and group needs one line saying what it is for. */
export function undescribed(surface) {
  const none = (x) => !(x.doc || '').trim()
  return [
    ...surface.functions.filter(none).map((f) => f.path),
    ...surface.topFunctions.filter(none).map((f) => f.path),
    ...[...surface.namespaces.values()].filter(none).map((n) => `${n.path} (namespace)`),
  ].sort()
}

/**
 * Types a function signature names that the package doesn't export: a caller can't import them and no
 * reference page can show them. Export each from src/index.ts.
 */
export const NOT_EXPORTED_ALLOWED = new Set([
  // The older attestation namespace is being removed; its types go with it.
  'AttestationCreateRequest', 'AttestationResponse', 'AttestationUpdateRequest',
  // Declared inside the iframe namespace, beside the one function that takes it.
  'IframeResizeOptions',
])
export function unexportedTypes(surface) {
  const { ts, checker, types } = surface
  const found = new Set()
  const visit = (node) => {
    const id = ts.isTypeReferenceNode(node) ? node.typeName : ts.isExpressionWithTypeArguments(node) ? node.expression : null
    if (id && ts.isIdentifier(id) && !types.has(id.text) && !NOT_EXPORTED_ALLOWED.has(id.text)) {
      let sym = checker.getSymbolAtLocation(id)
      if (sym && sym.flags & ts.SymbolFlags.Alias) sym = checker.getAliasedSymbol(sym)
      const d = sym && (sym.declarations || []).find((x) => ts.isInterfaceDeclaration(x) || ts.isTypeAliasDeclaration(x))
      const file = d ? d.getSourceFile().fileName.replace(/\\/g, '/') : ''
      if (d && file.includes('/src/') && !file.includes('/node_modules/')) found.add(id.text)
    }
    ts.forEachChild(node, visit)
  }
  for (const f of [...surface.functions, ...surface.topFunctions]) for (const d of f.decls) {
    for (const p of d.parameters) if (p.type) visit(p.type)
    if (d.type) visit(d.type)
    for (const t of d.typeParameters || []) visit(t)
  }
  return [...found].sort()
}

/** Pages over their size limit: [{ page, bytes, limit }]. */
export function overLimit(pages) {
  return Object.entries(pages).map(([page, text]) => {
    const limit = page === 'index.md' ? LIMITS.index : page.startsWith('shared-types') ? LIMITS.shared : LIMITS.page
    return { page, bytes: Buffer.byteLength(text), limit }
  }).filter((x) => x.bytes > x.limit)
}

/** Pages that differ from what is on disk, and files on disk no longer generated. */
export function stalePages(pages, dir = OUT) {
  const onDisk = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')) : []
  const changed = Object.keys(pages).filter((p) => !existsSync(join(dir, p)) || readFileSync(join(dir, p), 'utf8').replace(/\r\n?/g, '\n') !== pages[p])
  return [...changed, ...onDisk.filter((f) => !(f in pages))]
}

async function main() {
  const ts = createRequire(import.meta.url)('typescript')
  const surface = readSurface(ts)
  const pages = buildPages(surface)
  const over = overLimit(pages)
  for (const o of over) console.log(`Too big: ${o.page} is ${o.bytes} bytes, limit ${o.limit}.`)
  const bare = undescribed(surface)
  if (bare.length) console.log(`No description (${bare.length}): ${bare.slice(0, 20).join(', ')}${bare.length > 20 ? ', …' : ''}. Add a one-line comment above each.`)
  if (process.argv.includes('--check')) {
    const stale = stalePages(pages)
    if (stale.length) console.log(`docs/reference is out of date (${stale.length} pages): run \`npm run docs:reference\`.`)
    return stale.length || over.length || bare.length ? 1 : 0
  }
  if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })
  for (const [p, text] of Object.entries(pages)) writeFileSync(join(OUT, p), text)
  const sizes = Object.entries(pages).map(([p, t]) => [p, Buffer.byteLength(t)]).sort((a, b) => b[1] - a[1])
  console.log(`Wrote ${sizes.length} pages to docs/reference (${Math.round(sizes.reduce((a, [, b]) => a + b, 0) / 1024)} KB in all; index ${Math.round(Buffer.byteLength(pages['index.md']) / 1024)} KB; largest ${sizes.slice(0, 3).map(([p, b]) => `${p} ${Math.round(b / 1024)} KB`).join(', ')}).`)
  return over.length || bare.length ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code), (e) => { console.error(e); process.exit(1) })
}
