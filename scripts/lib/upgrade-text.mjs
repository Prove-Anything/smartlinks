// =============================================================================
// SDK calls written as TEXT: a data type's `read` recipe in the app manifest, a note in app.admin.json, an
// example in the app's AI guide. No type-check sees them, and JSON can't hold a `sl-upgrade: ok` note, so a
// call is only listed where its own text shows it is still written the SDK 2 way. One that has been moved
// is not listed again.
//
// The text is read by hand rather than parsed: a recipe is written for people and agents, and may hold a
// placeholder no parser takes (`parentId: <thread record id>`).
// =============================================================================

/**
 * The arguments of the call whose bracket opens at `open`, split at the commas between them, with comments
 * left out. Null where the bracket never closes.
 */
export function splitArguments(text, open) {
  const args = []
  let depth = 0
  let cur = ''
  for (let i = open; i < text.length; i++) {
    const ch = text[i]
    if (ch === '/' && text[i + 1] === '/') { const nl = text.indexOf('\n', i); if (nl < 0) return null; i = nl; cur += '\n'; continue }
    if (ch === '/' && text[i + 1] === '*') { const e = text.indexOf('*/', i + 2); if (e < 0) return null; i = e + 1; continue }
    if (ch === "'" || ch === '"' || ch === '`') {
      let j = i + 1
      while (j < text.length && text[j] !== ch && (ch === '`' || text[j] !== '\n')) j += text[j] === '\\' ? 2 : 1
      // A quote that never closes on its line is an apostrophe.
      if (text[j] === ch) { cur += text.slice(i, j + 1); i = j; continue }
    }
    if (ch === '(' || ch === '[' || ch === '{') { depth++; if (depth > 1) cur += ch; continue }
    if (ch === ')' || ch === ']' || ch === '}') {
      depth--
      if (depth > 0) { cur += ch; continue }
      if (cur.trim()) args.push(cur.trim())
      return args
    }
    if (ch === ',' && depth === 1) { args.push(cur.trim()); cur = ''; continue }
    cur += ch
  }
  return null
}

const isObject = (arg) => arg.startsWith('{')
const ELIDED = /^(?:…|\.\.\.)$/

/** The keys an object written as text names; `outer.inner` for one level down; `…` for anything spread in or left out. */
function keysOf(arg, inner = false) {
  const keys = new Set()
  if (!isObject(arg)) return keys
  for (const part of splitArguments(arg, 0) || []) {
    if (/^(?:…|\.\.\.)/.test(part)) { keys.add('…'); continue }
    const m = /^(?:'([^']+)'|"([^"]+)"|([\w$]+))\??\s*(?::\s*([\s\S]*))?$/.exec(part)
    if (!m) continue
    const key = m[1] || m[2] || m[3]
    keys.add(key)
    if (!inner && m[4]) for (const k of keysOf(m[4], true)) keys.add(key + '.' + k)
  }
  return keys
}

/** Is a call with these arguments already (ownId?, { named… })? The text's version of `reshape` in upgrade.mjs. */
function inNewShape(shape, args) {
  const as = (p) => (shape.as && shape.as[p]) || p
  if (!shape.own) return args.length === 1 + (shape.tail ? shape.tail.length : 0) && isObject(args[0])
  if (args.length !== 2 || isObject(args[0]) || !isObject(args[1])) return false
  // SDK 2 passed the parents in a row, never as a key: an object that names one is the new shape.
  const parents = shape.from.filter((p) => p !== shape.own && p !== shape.spread && /Id$/.test(p)).map(as)
  const keys = keysOf(args[1])
  return !parents.length || keys.has('…') || parents.some((p) => keys.has(p))
}

/** What is still written the SDK 2 way in one call, as a sentence for the report. Null where nothing is. */
export function faultOf(idx, name, args) {
  if (args && args.every((a) => ELIDED.test(a))) args = [] // `SL.products.get(…)` in a sentence: only its name is said
  const keys = new Set((args || []).flatMap((a) => [...keysOf(a)]))
  const newOwner = idx.unless.has(name) && idx.unless.get(name).some((k) => keys.has(k))
  const to = newOwner ? idx.renamesNext.get(name) : idx.renames.get(name)
  const shape = idx.args.get(to || name)
  const write = shape ? ` Write it as \`SL.${shape.usage}\`.` : ''
  if (to) return write || ` It is \`${to}\` now.`
  const gone = idx.removed.get(name)
  if (gone) return ` It is gone.${gone.to ? ` Use \`${gone.to}\`.` : ''}${gone.note ? ' ' + gone.note : ''}`
  if (!args) return shape ? ' Its bracket never closes, so the script can\'t read it.' + write : null
  if (!args.length) return null
  if (shape && !inNewShape(shape, args)) return write
  // Moved, but holding a word that went: `sort` on a list, a key that has a new name.
  const has = (o) => keys.has(o)
  const list = idx.lists.get(name)
  const passed = ((list && list.optionsRemoved) || []).filter(has)
  if (passed.length) return ` It passes ${passed.map((o) => '`' + o + '`').join(', ')}, which is gone.${list.note ? ' ' + list.note : ''}`
  const option = (idx.options.get(name) || []).find((o) => typeof o.argument !== 'number' && has(o.option))
  if (option) return ` It passes \`${option.option}\`. ${option.note}`
  const object = idx.objects.get(name)
  const old = object && [...Object.keys(object.keys || {}), object.lift, object.flatten].filter((k) => k && has(k))
  if (old && old.length) return ` It passes ${old.map((o) => '`' + o + '`').join(', ')}. Write it as \`SL.${object.usage}\`.`
  return null
}

/** Every SDK call in a piece of text that is still written the SDK 2 way: [{ index, name, note }]. */
export function callsToMove(idx, text) {
  const out = []
  for (const m of text.matchAll(/\bSL3?\.([A-Za-z][\w.]*)(?:<[^()]*?>)?\(/g)) {
    const note = faultOf(idx, m[1], splitArguments(text, m.index + m[0].length - 1))
    if (note) out.push({ index: m.index, name: m[1], note: note.trim() })
  }
  return out
}

/** The same for a JSON file, string by string (so `\"` and `\n` inside one are read as what they stand for). */
export function callsToMoveInJson(idx, raw) {
  const out = []
  for (const m of raw.matchAll(/"(?:[^"\\\n]|\\.)*"/g)) {
    if (!m[0].includes('SL')) continue
    let text
    try { text = JSON.parse(m[0]) } catch { continue }
    for (const c of callsToMove(idx, text)) out.push({ ...c, index: m.index })
  }
  return out
}

/**
 * `saveWith.method` in app.admin.json names the call that saves an app's answers or its imported rows, with
 * `admin: true` beside it. A name that changed is moved, and a call that chose the business's route by the
 * old admin flag is its twin in `.admin`. `all` is the table with nothing left out for an earlier run: beside
 * `admin: true` a plain name whose twin is in `.admin` always means the twin, whenever the app was moved.
 * Returns { text, moved: [{ index, from, to }], gone: [{ index, name, entry }] }.
 */
export function moveSaveMethods(idx, raw, all = idx) {
  const moved = [], gone = []
  const text = raw.replace(/"saveWith"\s*:\s*\{[^{}]*\}/g, (block, at) => {
    const admin = /"admin"\s*:\s*true\b/.test(block)
    return block.replace(/("method"\s*:\s*")((?:[^"\\]|\\.)*)"/, (_field, before, method, off) => {
      const index = at + off
      // More than one may be named: "SL.authKit.create / SL.authKit.update".
      const now = method.replace(/(\bSL3?\.)?\b([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+)/g, (whole, sl, name) => {
        if (/^SL3?\./.test(name)) return whole
        const twin = name.replace(/\.([^.]+)$/, '.admin.$1')
        let to = idx.renames.get(name) || (admin && all.renames.get(name) === twin ? twin : name)
        const flag = idx.admin.get(to)
        if (admin && flag && !flag.adminOnly) to = flag.to
        if (to === name) { if (idx.removed.has(name)) gone.push({ index, name, entry: idx.removed.get(name) }); return whole }
        moved.push({ index, from: name, to })
        return (sl || '') + to
      })
      return `${before}${now}"`
    })
  })
  return { text, moved, gone }
}
