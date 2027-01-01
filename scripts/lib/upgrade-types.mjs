// =============================================================================
// The type-led step of smartlinks-upgrade.
//
// The first step (upgrade.mjs) reads the app's code without any types: it knows which calls are the SDK's,
// not what they answer. So it can't tell that `page.data` reads a list, or that `existing.contactId` reads
// a contact. This step can: it type-checks the app against the new SDK and mends the places where the
// compiler itself says old-shaped code is reading a new-shaped answer:
//
//   page.data, res.tags, …        →  .items        a list's old key, read off a ListResult
//   rows.map(…), for (… of rows)  →  the list's `.items`, where the code wants the array a list used to be
//   contact.contactId             →  .id           a field the table says only changed name (`mechanical`)
//
// It acts only on an error the type-check reports, on a type the SDK declares. Code that is already right
// has no such error, so a second run changes nothing, and so does a run on an app written for this SDK.
// It needs the app's packages installed and this major of the SDK among them; without, it says so and the
// first step's work stands on its own.
// =============================================================================

import fs from 'node:fs'
import path from 'node:path'

const SDK_NAMES = ['@proveanything/smartlinks', '@proveanything/smartlinks-v3']
// What code does with an array: a name here, read off a list result, means the code still expects the array.
const ARRAY_MEMBERS = new Set(['length', 'map', 'filter', 'forEach', 'find', 'findIndex', 'findLast', 'findLastIndex', 'some', 'every', 'reduce',
  'reduceRight', 'slice', 'sort', 'concat', 'includes', 'indexOf', 'lastIndexOf', 'join', 'flat', 'flatMap', 'at', 'push', 'pop', 'shift',
  'unshift', 'splice', 'reverse', 'entries', 'fill', 'toSorted', 'toReversed'])
// "X is not assignable to Y", in the forms the compiler words it.
const NOT_ASSIGNABLE = new Set([2322, 2345, 2739, 2740, 2741])
const NO_SUCH_PROPERTY = 2339
const NOT_ITERABLE = new Set([2488, 2461, 2548, 2549])

const norm = (p) => path.resolve(p).replace(/\\/g, '/').toLowerCase()

/** How many places in this text the parser can't read. */
const syntaxErrors = (ts, fileName, text) => ts.createSourceFile(fileName, text, ts.ScriptTarget.Latest, false).parseDiagnostics.length

/** The tsconfig the app's own source is checked with: the one named, or the usual ones. */
export function findProject(appDir, project = null) {
  for (const name of project ? [project] : ['tsconfig.app.json', 'tsconfig.json']) {
    const p = path.resolve(appDir, name)
    if (fs.existsSync(p)) return p
  }
  return null
}

/**
 * Folders holding this major of the SDK, as the app's own imports resolve them.
 *
 * It is the SDK's own name that decides. A host carries SDK 3 under a second name beside the SDK 2 its own
 * code is written for; type-checking that code against SDK 2 would say nothing about the move, so there are
 * no folders for it and the step does not run.
 */
function sdkRoots(ts, options, host, from, major) {
  const roots = []
  let other = null
  for (const spec of SDK_NAMES) {
    const hit = ts.resolveModuleName(spec, from, options, host).resolvedModule
    if (!hit) { if (spec === SDK_NAMES[0]) break; continue }
    for (let d = path.dirname(hit.resolvedFileName), i = 0; i < 8; i++, d = path.dirname(d)) {
      const pj = path.join(d, 'package.json')
      if (!fs.existsSync(pj)) continue
      try {
        const pkg = JSON.parse(fs.readFileSync(pj, 'utf8'))
        if (String(pkg.version).split('.')[0] === String(major)) roots.push(norm(d) + '/')
        else if (spec === SDK_NAMES[0]) return { roots: [], other: pkg.version }
      } catch { /* unreadable: not it */ }
      break
    }
    if (spec === SDK_NAMES[0] && !roots.length) break
  }
  return { roots, other }
}

/**
 * Find and plan the type-led fixes.
 *   texts     Map(absolute file → text) of files the first step changed but may not have written yet.
 *   sdkTypes  check against this SDK type entry in place of the one the app has installed (the trial in
 *             scripts/upgrade-trial.mjs: "this app, as if this SDK were installed")
 *   mend      false to only count the type-check's errors, changing nothing
 * Returns { ran, why?, fixes: [{ file, line, what }], changed: Map(absolute file → text), errorsLeft, left: [the errors, one line each], project }.
 */
export function typedFixes({ ts, appDir, table, texts = new Map(), project = null, applyEdits, maxRounds = 4, sdkTypes = null, mend = true }) {
  const none = (why) => ({ ran: false, why, fixes: [], changed: new Map(), errorsLeft: null, left: [], project: null })
  const config = findProject(appDir, project)
  if (!config) return none(project ? `${project} was not found` : 'the app has no tsconfig.json')
  const major = table.sdk.to
  let parsed
  try { parsed = ts.getParsedCommandLineOfConfigFile(config, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} }) } catch { parsed = null }
  if (!parsed || !parsed.fileNames.length) return none(`${path.basename(config)} names no source files`)
  const options = { ...parsed.options, noEmit: true, skipLibCheck: true, composite: false, incremental: false, declaration: false, declarationMap: false }
  delete options.tsBuildInfoFile
  if (sdkTypes) {
    options.paths = { ...(options.paths || {}), '@proveanything/smartlinks': [path.resolve(sdkTypes)] }
    if (!options.baseUrl && !options.pathsBasePath) options.pathsBasePath = appDir
    delete options.rootDir // the SDK's types sit outside the app here, and nothing is emitted
  }

  // Without this check the compiler never says a value may be missing, so the edits can't rely on it to.
  const seesMissing = options.strictNullChecks ?? options.strict ?? false

  // The first step's changes, and then this step's own, are read from memory: nothing is written from here.
  const overlay = new Map() // normalised path → { file, text }
  for (const [file, text] of texts) overlay.set(norm(file), { file, text })
  const host = ts.createCompilerHost(options, true)
  const readFile = host.readFile.bind(host)
  const getSourceFile = host.getSourceFile.bind(host)
  const parsedFiles = new Map() // normalised path → { text, sf }: a file that hasn't changed is parsed once
  host.readFile = (f) => (overlay.has(norm(f)) ? overlay.get(norm(f)).text : readFile(f))
  host.getSourceFile = (f, langOrOptions, onError, shouldCreate) => {
    const k = norm(f)
    if (!overlay.has(k)) {
      if (!parsedFiles.has(k)) parsedFiles.set(k, { text: null, sf: getSourceFile(f, langOrOptions, onError, shouldCreate) })
      return parsedFiles.get(k).sf
    }
    const text = overlay.get(k).text
    const had = parsedFiles.get(k)
    if (had && had.text === text) return had.sf
    const sf = ts.createSourceFile(f, text, langOrOptions, true)
    parsedFiles.set(k, { text, sf })
    return sf
  }

  const { roots, other } = sdkRoots(ts, options, host, parsed.fileNames[0], major)
  if (!roots.length) return none(other ? `the app has SDK ${other} installed, not SDK ${major}` : `SDK ${major} is not installed in the app`)
  const inSdk = (fileName) => { const f = norm(fileName); return roots.some((r) => f.startsWith(r)) }

  // From the table: the old key of each list, and the fields that only changed name.
  const listKeys = new Set()
  const fieldRenames = new Map() // 'Type.old' → 'new'
  for (const c of table.changes) {
    if (c.kind === 'list' && c.was && c.was !== 'array' && c.was !== 'items') listKeys.add(c.was)
    if (c.what === 'field' && c.mechanical && c.to) {
      const [type, from] = String(c.name).split('.')
      const [toType, to] = String(c.to).split('.')
      if (from && to && type === toType) fieldRenames.set(`${type}.${from}`, to)
    }
  }

  const appRoot = norm(appDir) + '/'
  const fixes = []
  const changed = new Map() // absolute file → text
  let program = null
  let errorsLeft = null
  let left = []
  const leaveAlone = new Set() // files an edit would have made unreadable: theirs to mend by hand

  for (let round = 0; round < maxRounds; round++) {
    program = ts.createProgram(parsed.fileNames, options, host, program || undefined)
    const checker = program.getTypeChecker()
    const byFile = new Map() // SourceFile → [edit]
    let errors = 0
    const lines = [] // each error as the compiler prints it

    const typeOf = (n) => { try { return checker.getTypeAtLocation(n) } catch { return null } }
    const declaredInSdk = (sym) => !!(sym && sym.declarations && sym.declarations.some((d) => inSdk(d.getSourceFile().fileName)))
    /** A list result: the SDK's `{ items, nextCursor }`, on its own or with more beside it. */
    const listShape = (t) => {
      if (!t || (t.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown))) return null
      const nn = checker.getNonNullableType(t)
      if (nn.isUnion()) return nn.types.length && nn.types.every((x) => listShape(x)) ? nn : null
      const items = nn.getProperty('items')
      return items && nn.getProperty('nextCursor') && declaredInSdk(items) ? nn : null
    }
    const maybeMissing = (t) => !!(t && checker.getNonNullableType(t) !== t)
    const promised = (t) => {
      if (!t || typeof checker.getAwaitedType !== 'function') return null
      const a = checker.getAwaitedType(t)
      return a && a !== t ? a : null
    }
    /** The SDK's names for a type: its own, and those of what it extends or is made of. */
    const sdkNames = (t, depth = 0, out = new Set()) => {
      if (!t || depth > 4) return out
      for (const sym of [t.aliasSymbol, t.symbol]) if (declaredInSdk(sym)) out.add(sym.name)
      if (t.isIntersection && t.isIntersection()) for (const x of t.types) sdkNames(x, depth + 1, out)
      try { for (const b of checker.getBaseTypes(t.target || t) || []) sdkNames(b, depth + 1, out) } catch { /* not an interface */ }
      return out
    }
    /** The new name of field `key` on this type, or null. Every side of a union has to agree. */
    const renamedField = (t, key) => {
      if (!t || (t.flags & ts.TypeFlags.Any)) return null
      const nn = checker.getNonNullableType(t)
      const one = (x) => { for (const name of sdkNames(x)) { const to = fieldRenames.get(`${name}.${key}`); if (to) return to } return null }
      if (!nn.isUnion()) return one(nn)
      const all = nn.types.map(one)
      return all[0] && all.every((x) => x === all[0]) ? all[0] : null
    }

    for (const sf of program.getSourceFiles()) {
      const f = norm(sf.fileName)
      if (sf.isDeclarationFile || !f.startsWith(appRoot) || f.includes('/node_modules/')) continue
      // 6059: "not under rootDir". True of the SDK's own source when the trial stands it in for the installed
      // package (TypeScript 6 takes the project's folder as the root); nothing an app would see.
      const diags = program.getSemanticDiagnostics(sf).filter((d) => !(sdkTypes && d.code === 6059))
      errors += diags.length
      if (!diags.length) continue
      for (const d of diags) {
        const at = d.start == null ? { line: 0, character: 0 } : sf.getLineAndCharacterOfPosition(d.start)
        lines.push(`${path.relative(appDir, sf.fileName).replace(/\\/g, '/')}(${at.line + 1},${at.character + 1}): TS${d.code} ${typeof d.messageText === 'string' ? d.messageText : d.messageText.messageText}`)
      }
      if (leaveAlone.has(f)) continue
      const edits = []
      const notes = []
      const seenEdit = new Set()
      const lineOf = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1
      const edit = (start, end, text, node, what) => {
        const k = `${start}:${end}:${text}`
        if (seenEdit.has(k)) return true
        seenEdit.add(k)
        edits.push({ start, end, text })
        if (what) notes.push({ file: path.relative(appDir, sf.fileName).replace(/\\/g, '/'), line: lineOf(node), what })
        return true
      }
      const nodeAt = (pos, end) => {
        let best = sf
        const walk = (n) => { if (n.getStart(sf) <= pos && end <= n.getEnd()) { best = n; ts.forEachChild(n, walk) } }
        ts.forEachChild(sf, walk)
        return best
      }
      const primary = (e) => ts.isIdentifier(e) || ts.isPropertyAccessExpression(e) || ts.isElementAccessExpression(e) || ts.isCallExpression(e)
        || ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e) || e.kind === ts.SyntaxKind.ThisKeyword
      const declFixed = new Set()

      /**
       * A name that holds a list result and is only ever used as the array it was: read `.items` once, where
       * the name is set, so every use (also one the type-check lets through, like `rows[0]`) sees the array.
       */
      const fixWhereSet = (id) => {
        const sym = checker.getSymbolAtLocation(id)
        const d = sym && sym.valueDeclaration
        if (!d || !ts.isVariableDeclaration(d) || !ts.isIdentifier(d.name) || d.type || !d.initializer || d.getSourceFile() !== sf) return false
        if (!ts.isVariableDeclarationList(d.parent) || !(d.parent.flags & ts.NodeFlags.Const)) return false
        let init = d.initializer
        while (ts.isParenthesizedExpression(init)) init = init.expression
        const t = typeOf(init)
        const shape = listShape(t)
        if (!shape || maybeMissing(t) || !(ts.isAwaitExpression(init) || primary(init))) return false
        if (declFixed.has(d.pos)) return true
        // Any use that reads the list result as one (`.items`, `.nextCursor`, something beside them) rules it out.
        let asList = false
        const look = (n) => {
          if (asList) return
          if (ts.isIdentifier(n) && n.text === id.text && n !== d.name && checker.getSymbolAtLocation(n) === sym) {
            const p = n.parent
            if (ts.isPropertyAccessExpression(p) && p.expression === n && shape.getProperty(p.name.text)) asList = true
          }
          ts.forEachChild(n, look)
        }
        look(sf)
        if (asList) return false
        declFixed.add(d.pos)
        return appendItems(d.initializer, !seesMissing && !ts.isAwaitExpression(init), true)
      }
      /** Read `.items` off an expression that is a list result. */
      const appendItems = (e, optional, plain = false) => {
        if (!plain && ts.isIdentifier(e) && fixWhereSet(e)) return true
        const dot = (optional || maybeMissing(typeOf(e)) ? '?.' : '.') + 'items'
        const what = 'the list is in `.items`'
        // `{ rows }` is a name and a value in one word: written out, so that only the value changes.
        if (ts.isShorthandPropertyAssignment(e.parent) && e.parent.name === e) return edit(e.getEnd(), e.getEnd(), `: ${e.text}${dot}`, e, what)
        if (primary(e)) return edit(e.getEnd(), e.getEnd(), dot, e, what)
        edit(e.getStart(sf), e.getStart(sf), '(', e, null)
        return edit(e.getEnd(), e.getEnd(), ')' + dot, e, what)
      }
      /** Mend an expression that should be an array and is, or may be, a list result. */
      const toArray = (e, optional = false) => {
        // What is in the brackets first: `(rows || [])` is mended at `rows`, not after the bracket.
        if (ts.isParenthesizedExpression(e)) return toArray(e.expression, optional) || (listShape(typeOf(e)) ? appendItems(e, optional) : false)
        if (ts.isBinaryExpression(e) && (e.operatorToken.kind === ts.SyntaxKind.BarBarToken || e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)) {
          // `rows || []`: the author allowed for nothing coming back, so the read allows for it too.
          const a = toArray(e.left, true), b = toArray(e.right, optional)
          return a || b
        }
        if (ts.isConditionalExpression(e)) { const a = toArray(e.whenTrue, optional), b = toArray(e.whenFalse, optional); return a || b }
        const t = typeOf(e)
        if (listShape(t)) return appendItems(e, optional)
        // A promise of a list, handed on unawaited.
        if (listShape(promised(t)) && primary(e)) return edit(e.getEnd(), e.getEnd(), '.then((r) => r.items)', e, 'the list is in `.items`')
        return false
      }

      /**
       * A list result copied with its rows changed (`{ ...old, cards: old.cards.map(…) }`): the key goes with the read
       * beside it. Left behind, the copy keeps its old rows, and the type-check says nothing (one more key is allowed).
       */
      const fixCopy = (key) => {
        for (let p = key.parent; p && !ts.isStatement(p); p = p.parent) {
          if (!ts.isPropertyAssignment(p) || p.name.getText(sf) !== key.text) continue
          if (p.parent.properties.some((x) => ts.isSpreadAssignment(x) && listShape(typeOf(x.expression)))) edit(p.name.getStart(sf), p.name.getEnd(), 'items', p.name, `\`${key.text}\` is \`items\``)
          return
        }
      }

      for (const d of diags) {
        if (d.start == null) continue
        const n = nodeAt(d.start, d.start + (d.length || 0))
        const message = typeof d.messageText === 'string' ? d.messageText : d.messageText.messageText

        if (d.code === NO_SUCH_PROPERTY && ts.isIdentifier(n)) {
          const p = n.parent
          if (ts.isPropertyAccessExpression(p) && p.name === n) {
            const t = typeOf(p.expression)
            if (listShape(t)) {
              if (listKeys.has(n.text)) { edit(n.getStart(sf), n.getEnd(), 'items', n, `\`.${n.text}\` is \`.items\``); fixCopy(n) }
              else if (ARRAY_MEMBERS.has(n.text)) toArray(p.expression, !!p.questionDotToken)
              continue
            }
            const to = renamedField(t, n.text)
            if (to) { edit(n.getStart(sf), n.getEnd(), to, n, `\`.${n.text}\` is \`.${to}\``); continue }
            // `(rows || []).filter(…)`: an array on one side, a list result on the other.
            if (ARRAY_MEMBERS.has(n.text)) toArray(p.expression, !!p.questionDotToken)
          } else if (ts.isBindingElement(p) && ts.isObjectBindingPattern(p.parent) && ts.isVariableDeclaration(p.parent.parent) && p.parent.parent.initializer && !p.dotDotDotToken) {
            // const { data } = await x.list(…)   ·   const { contactId } = await contacts.getMine(…)
            const key = p.propertyName || p.name
            if (!ts.isIdentifier(key)) continue
            const t = typeOf(p.parent.parent.initializer)
            const to = listShape(t) ? (listKeys.has(key.text) ? 'items' : null) : renamedField(t, key.text)
            if (!to) continue
            if (p.propertyName) edit(key.getStart(sf), key.getEnd(), to, key, `\`${key.text}\` is \`${to}\``)
            else edit(key.getStart(sf), key.getEnd(), `${to}: ${key.text}`, key, `\`${key.text}\` is \`${to}\``)
          }
          continue
        }

        if (NOT_ITERABLE.has(d.code)) { if (n.kind !== ts.SyntaxKind.SourceFile) toArray(n); continue }

        if (NOT_ASSIGNABLE.has(d.code)) {
          // Only where the code wants an array: `Promise<Row[]>`, `const rows: Row[] = …`, a parameter that is one.
          const target = d.code === 2739 || d.code === 2740 ? (/from type '(.*?)':/.exec(message) || [])[1]
            : d.code === 2741 ? (/required in type '(.*)'\.?$/.exec(message) || [])[1]
            : (/to (?:parameter of )?type '(.*)'\.?$/.exec(message) || [])[1]
          // …or a promise of one, where a call is handed on unawaited.
          // …or of one that may not be there yet: `Row[] | undefined`.
          const wanted = target ? target.trim().replace(/^Promise<(.*)>$/, '$1').replace(/( \| (undefined|null))+$/, '') : ''
          if (!/(\[\]|^(?:Readonly)?Array<.*>)$/.test(wanted)) continue
          let e = null
          if (ts.isReturnStatement(n)) e = n.expression
          // <Table rows={page} />: the compiler points at the attribute's name; the list is in its braces.
          else if (ts.isJsxAttribute(n.parent) && n.parent.name === n) e = n.parent.initializer && ts.isJsxExpression(n.parent.initializer) ? n.parent.initializer.expression : null
          else if (ts.isIdentifier(n) && ts.isVariableDeclaration(n.parent) && n.parent.name === n) e = n.parent.initializer
          else if (ts.isIdentifier(n) && ts.isPropertyAssignment(n.parent) && n.parent.name === n) e = n.parent.initializer
          else if (ts.isPropertyAssignment(n)) e = n.initializer
          else if (ts.isVariableDeclaration(n)) e = n.initializer
          else if (n.kind !== ts.SyntaxKind.SourceFile && !(typeof ts.isStatement === 'function' && ts.isStatement(n))) e = n
          // Handed on as it is, a value not there yet did no harm; reading `.items` off it would.
          if (e) toArray(e, !seesMissing && (ts.isIdentifier(e) || ts.isPropertyAccessExpression(e)))
        }
      }
      if (edits.length) byFile.set(sf, { edits, notes })
    }

    if (!byFile.size || !mend) { errorsLeft = errors; left = lines; break }
    for (const [sf, { edits, notes }] of byFile) {
      const text = applyEdits(sf.text, edits)
      const k = norm(sf.fileName)
      // Never hand back a file that no longer parses: its errors stay in the count, for a person.
      if (syntaxErrors(ts, sf.fileName, text) > syntaxErrors(ts, sf.fileName, sf.text)) { leaveAlone.add(k); continue }
      fixes.push(...notes)
      const file = overlay.has(k) ? overlay.get(k).file : path.resolve(sf.fileName)
      overlay.set(k, { file, text })
      changed.set(file, text)
    }
  }

  return { ran: true, fixes, changed, errorsLeft, left, project: path.basename(config), refused: refusedOptions() }

  /**
   * Options a list doesn't take, in an object the compiler lets through. It refuses a key written in the call
   * (`list({ collectionId, productId })`) and says nothing about one that arrives in a spread or in an object
   * built earlier (`list({ ...options, collectionId })`). The API refuses it all the same, when the call runs.
   */
  function refusedOptions() {
    program = ts.createProgram(parsed.fileNames, options, host, program || undefined)
    const checker = program.getTypeChecker()
    const out = []
    const bare = (e) => { while (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isNonNullExpression(e) || (ts.isSatisfiesExpression && ts.isSatisfiesExpression(e))) e = e.expression; return e }
    const parts = (t) => { const nn = checker.getNonNullableType(t); return nn.isUnion() ? nn.types : [nn] }
    const open = (t) => parts(t).some((x) => (x.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown | ts.TypeFlags.TypeParameter)) || checker.getIndexInfoOfType(x, ts.IndexKind.String) || !(x.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection)))
    const propOf = (t, key, at) => { for (const x of parts(t)) { const s = checker.getPropertyOfType(x, key); if (s) return checker.getTypeOfSymbolAtLocation(s, at) } return null }
    /** The keys of `e`'s type that `wanted` has no place for. What is written out is the compiler's to check. */
    const extras = (e, wanted, found) => {
      if (!wanted || open(wanted)) return
      const o = bare(e)
      if (ts.isObjectLiteralExpression(o)) {
        for (const p of o.properties) {
          if (ts.isSpreadAssignment(p)) extras(p.expression, wanted, found)
          else if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name)) { const inner = propOf(wanted, p.name.text, o); if (inner) extras(p.initializer, inner, found) }
        }
        return
      }
      if (ts.isConditionalExpression(o)) { extras(o.whenTrue, wanted, found); extras(o.whenFalse, wanted, found); return }
      const t = checker.getTypeAtLocation(o)
      if (open(t) || parts(t).some((x) => checker.isArrayType(x) || checker.isTupleType(x) || x.getCallSignatures().length)) return
      for (const x of parts(t)) for (const s of checker.getPropertiesOfType(x)) if (!propOf(wanted, s.name, o)) found.add(s.name)
    }
    const isList = (t) => {
      const a = t && typeof checker.getAwaitedType === 'function' ? checker.getAwaitedType(t) : null
      const items = a && checker.getPropertyOfType(a, 'items')
      return !!(items && checker.getPropertyOfType(a, 'nextCursor') && (items.declarations || []).some((d) => inSdk(d.getSourceFile().fileName)))
    }
    for (const sf of program.getSourceFiles()) {
      if (sf.isDeclarationFile || inSdk(sf.fileName) || !norm(sf.fileName).startsWith(appRoot) || /\/node_modules\//.test(norm(sf.fileName))) continue
      const visit = (n) => {
        ts.forEachChild(n, visit)
        if (!ts.isCallExpression(n) || !n.arguments.length) return
        let sig = null
        try { sig = checker.getResolvedSignature(n) } catch { return }
        const made = sig && sig.getDeclaration && sig.getDeclaration()
        if (!made || !inSdk(made.getSourceFile().fileName) || !isList(sig.getReturnType())) return
        const found = new Set()
        sig.getParameters().forEach((p, i) => { if (n.arguments[i] && !ts.isSpreadElement(n.arguments[i])) extras(n.arguments[i], checker.getTypeOfSymbolAtLocation(p, n), found) })
        if (!found.size) return
        const callee = n.expression
        out.push({
          file: path.relative(appDir, overlay.has(norm(sf.fileName)) ? overlay.get(norm(sf.fileName)).file : path.resolve(sf.fileName)).replace(/\\/g, '/'),
          line: sf.getLineAndCharacterOfPosition(callee.getStart(sf)).line + 1,
          name: callee.getText(sf).replace(/\s+/g, '').replace(/^SL3?\./, ''),
          options: [...found],
        })
      }
      visit(sf)
    }
    return out
  }
}
