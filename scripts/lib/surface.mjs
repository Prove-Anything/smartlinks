// =============================================================================
// surface — the SDK as its callers see it: every exported function (by its dotted path, `products.admin.get`)
// and every exported type, with which types each one names. Shared by the type check (scripts/types.mjs) and
// the agent index (scripts/sdk-index.mjs).
// =============================================================================
import { dirname, join, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const ENTRY = join(ROOT, 'src', 'index.ts')

/**
 * { functions, types, namespaces, checker, ts }
 *   functions  [{ path, ns, fn, decls, doc, refs:Set<type>, returns:Type|null, file }]
 *   types      Map<name, { name, decls, doc, refs:Set<type>, file, symbol }>
 *   namespaces Map<path, { path, doc }>
 */
export function readSurface(ts, entryFile = ENTRY) {
  const program = ts.createProgram([entryFile], {
    noEmit: true, skipLibCheck: true, target: ts.ScriptTarget.ES2020, strict: true,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.NodeJs, esModuleInterop: true,
  })
  const checker = program.getTypeChecker()
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(entryFile))
  if (!moduleSymbol) throw new Error(`${entryFile} exports nothing`)
  const isSdk = (d) => !!d && !d.getSourceFile().isDeclarationFile && d.getSourceFile().fileName.replace(/\\/g, '/').includes('/src/')
  const fileOf = (d) => relative(ROOT, d.getSourceFile().fileName).replace(/\\/g, '/')
  const docOf = (s) => ts.displayPartsToString(s.getDocumentationComment(checker)).trim()

  const functions = [], types = new Map(), namespaces = new Map(), typeSymbols = new Map()
  const values = [] // everything else callers get: top-level functions, classes, constants (their declarations name types too)
  const seen = new Set()
  const walk = (symbol, prefix, depth) => {
    if (depth > 6) return
    for (let s of checker.getExportsOfModule(symbol)) {
      const name = s.getName()
      if (s.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s)
      const full = prefix ? `${prefix}.${name}` : name
      const decls = (s.declarations || []).filter(isSdk)
      if (!decls.length) continue
      if ((s.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias)) && !prefix) {
        if (!types.has(name)) { types.set(name, { name, decls: decls.filter((d) => ts.isInterfaceDeclaration(d) || ts.isTypeAliasDeclaration(d)), doc: docOf(s), refs: new Set(), file: fileOf(decls[0]), symbol: s }); typeSymbols.set(s, name) }
      }
      if (!prefix && (s.flags & (ts.SymbolFlags.Function | ts.SymbolFlags.Class | ts.SymbolFlags.Variable))) values.push({ name, decls, doc: docOf(s) })
      if ((s.flags & ts.SymbolFlags.Function) && prefix) {
        const fds = decls.filter((x) => ts.isFunctionDeclaration(x))
        if (fds.length) functions.push({ path: full, ns: prefix, fn: name, decls: fds, doc: docOf(s), refs: new Set(), file: fileOf(fds[0]), symbol: s })
      }
      // A namespace put together as an object (`export const ai = { chat: { … }, models: { list: x.list } }`).
      const v = (s.flags & ts.SymbolFlags.Variable) && decls.find((d) => ts.isVariableDeclaration(d) && d.initializer && ts.isObjectLiteralExpression(d.initializer))
      if (v && !seen.has(full)) { seen.add(full); namespaces.set(full, { path: full, doc: docOf(s) }); walkObject(v.initializer, full, depth + 1) }
      if ((s.flags & (ts.SymbolFlags.ValueModule | ts.SymbolFlags.NamespaceModule)) && !seen.has(full)) {
        seen.add(full)
        if (prefix || decls.some((d) => ts.isModuleDeclaration(d))) namespaces.set(full, { path: full, doc: docOf(s) })
        walk(s, full, depth + 1)
      }
    }
  }
  function walkObject(obj, prefix, depth) {
    if (depth > 8) return
    for (const pr of obj.properties) {
      if (!pr.name || !(ts.isPropertyAssignment(pr) || ts.isShorthandPropertyAssignment(pr))) continue
      const name = pr.name.getText().replace(/^['"]|['"]$/g, '')
      const full = `${prefix}.${name}`
      const init = ts.isPropertyAssignment(pr) ? pr.initializer : pr.name
      if (ts.isObjectLiteralExpression(init)) { const own = checker.getSymbolAtLocation(pr.name); namespaces.set(full, { path: full, doc: own ? docOf(own) : '' }); walkObject(init, full, depth + 1); continue }
      let sym = checker.getSymbolAtLocation(ts.isPropertyAccessExpression(init) ? init.name : init)
      if (ts.isShorthandPropertyAssignment(pr)) sym = checker.getShorthandAssignmentValueSymbol(pr)
      if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym)
      if (!sym) continue
      const decls = (sym.declarations || []).filter(isSdk)
      if (sym.flags & ts.SymbolFlags.Function) {
        const fds = decls.filter((x) => ts.isFunctionDeclaration(x))
        if (fds.length) functions.push({ path: full, ns: prefix, fn: name, decls: fds, doc: docOf(sym), refs: new Set(), file: fileOf(fds[0]), symbol: sym })
      } else if ((sym.flags & (ts.SymbolFlags.ValueModule | ts.SymbolFlags.NamespaceModule)) && !seen.has(full)) {
        seen.add(full); namespaces.set(full, { path: full, doc: docOf(sym) }); walk(sym, full, depth + 1)
      }
    }
  }
  walk(moduleSymbol, '', 0)

  // Which exported types a declaration names (type references, by symbol, through aliases).
  const refsIn = (node, into) => {
    const visit = (n) => {
      if (ts.isTypeReferenceNode(n) || ts.isExpressionWithTypeArguments(n) || ts.isTypeQueryNode(n)) {
        const id = ts.isTypeReferenceNode(n) ? n.typeName : ts.isTypeQueryNode(n) ? n.exprName : n.expression
        let sym = checker.getSymbolAtLocation(ts.isQualifiedName(id) ? id.right : id)
        if (sym && (sym.flags & ts.SymbolFlags.Alias)) sym = checker.getAliasedSymbol(sym)
        const t = sym && typeSymbols.get(sym)
        if (t) into.add(t)
      }
      if (ts.isImportTypeNode(n)) { // import('../types/x').Y
        const t = checker.getTypeFromTypeNode(n)
        const sym = t && (t.aliasSymbol || t.getSymbol())
        if (sym && typeSymbols.get(sym)) into.add(typeSymbols.get(sym))
      }
      ts.forEachChild(n, visit)
    }
    visit(node)
  }
  for (const f of functions) {
    for (const d of f.decls) {
      for (const p of d.parameters) if (p.type) refsIn(p.type, f.refs)
      if (d.type) refsIn(d.type, f.refs)
      if (!d.type) { // inferred return: name what the checker sees
        const sig = checker.getSignatureFromDeclaration(d)
        const t = sig && checker.getReturnTypeOfSignature(sig)
        const s = t && (t.aliasSymbol || t.getSymbol())
        if (s && typeSymbols.get(s)) f.refs.add(typeSymbols.get(s))
      }
    }
    const last = f.decls[f.decls.length - 1]
    const sig = checker.getSignatureFromDeclaration(f.decls[0])
    f.returns = sig ? checker.getReturnTypeOfSignature(sig) : null
    f.sigText = f.decls.length > 1 ? f.decls.slice(0, -1) : [last]
  }
  const valueRefs = new Set()
  for (const v of values) for (const d of v.decls) refsIn(d, valueRefs)
  for (const t of types.values()) for (const d of t.decls) {
    if (ts.isInterfaceDeclaration(d)) { for (const h of d.heritageClauses || []) refsIn(h, t.refs); for (const m of d.members) refsIn(m, t.refs) }
    else refsIn(d.type, t.refs)
    t.refs.delete(t.name)
  }
  const topFunctions = values.filter((v) => v.decls.some((d) => ts.isFunctionDeclaration(d))).map((v) => ({ path: v.name, ns: '', fn: v.name, decls: v.decls.filter((d) => ts.isFunctionDeclaration(d)), doc: v.doc || '', refs: new Set() }))
  for (const f of topFunctions) for (const d of f.decls) { for (const pr of d.parameters) if (pr.type) refsIn(pr.type, f.refs); if (d.type) refsIn(d.type, f.refs) }
  // Classes callers get from the root (the errors the SDK throws, mostly): their own doc and each member's.
  const memberDoc = (m) => { const sym = m.name && checker.getSymbolAtLocation(m.name); return sym ? docOf(sym) : '' }
  const classes = values.filter((v) => v.decls.some((d) => ts.isClassDeclaration(d))).map((v) => {
    const d = v.decls.find((x) => ts.isClassDeclaration(x))
    const ext = (d.heritageClauses || []).flatMap((h) => h.types.map((t) => t.expression.getText()))[0] || ''
    const text = (n) => n.getText().replace(/\s+/g, ' ')
    const members = []
    for (const m of d.members) {
      const mods = (m.modifiers || []).map((x) => x.kind)
      if (mods.includes(ts.SyntaxKind.PrivateKeyword) || mods.includes(ts.SyntaxKind.ProtectedKeyword)) continue
      if (ts.isConstructorDeclaration(m)) {
        for (const p of m.parameters) if ((p.modifiers || []).some((x) => x.kind === ts.SyntaxKind.PublicKeyword || x.kind === ts.SyntaxKind.ReadonlyKeyword))
          members.push({ name: p.name.getText(), sig: `${p.name.getText()}${p.questionToken ? '?' : ''}: ${p.type ? text(p.type) : 'unknown'}`, doc: memberDoc(p) })
      } else if (ts.isPropertyDeclaration(m)) members.push({ name: m.name.getText(), sig: `${m.name.getText()}${m.questionToken ? '?' : ''}: ${m.type ? text(m.type) : m.initializer ? text(m.initializer) : 'unknown'}`, doc: memberDoc(m) })
      else if (ts.isGetAccessorDeclaration(m)) members.push({ name: m.name.getText(), sig: `${m.name.getText()}: ${m.type ? text(m.type) : 'unknown'}`, doc: memberDoc(m) })
      else if (ts.isMethodDeclaration(m)) members.push({ name: m.name.getText(), sig: `${m.name.getText()}(${m.parameters.map(text).join(', ')})${m.type ? ': ' + text(m.type) : ''}`, doc: memberDoc(m) })
    }
    return { name: v.name, extends: ext, doc: v.doc || '', members, file: fileOf(d) }
  })
  return { functions, types, namespaces, valueRefs, topFunctions, classes, checker, ts, program }
}

/** Every type reachable from these names, through the types they name. */
export function reach(types, names) {
  const out = new Set(), todo = [...names]
  while (todo.length) {
    const n = todo.pop()
    if (out.has(n) || !types.has(n)) continue
    out.add(n)
    for (const r of types.get(n).refs) todo.push(r)
  }
  return out
}
