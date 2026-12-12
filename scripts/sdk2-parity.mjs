#!/usr/bin/env node
/**
 * Is SDK 3 level with SDK 2?
 *
 * SDK 2 (`main`) and SDK 3 (`v3`) are two lines kept side by side, and each SDK 2 change is carried
 * across by hand. This says when one was missed: every name SDK 2 exports (a function as
 * `namespace.fn`, a type by its name) must be in SDK 3 too, or in upgrade/3.json as renamed or removed.
 *
 * SDK 2's names are kept in test/fixtures/sdk2-names.json, read from the published package:
 *
 *   node scripts/sdk2-parity.mjs            compare the saved names with this source (offline)
 *   node scripts/sdk2-parity.mjs --refresh  read the newest 2.x from npm, save its names, then compare
 *   node scripts/sdk2-parity.mjs --latest   also refuse when npm has a newer 2.x than the saved names
 *                                           (run before every SDK 3 publish: see prepublishOnly)
 *
 * Exit code: 0 = level; 2 = names missing, or (--latest) the saved names are behind npm; 1 = could not run.
 *
 * What it cannot see: a field added to a type SDK 3 already has, a new option on a function, a changed
 * return shape. Those still need reading the SDK 2 change. It compares names, nothing else.
 */
import { execSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(here, '..')
const NAMES = join(ROOT, 'test', 'fixtures', 'sdk2-names.json')
const PACKAGE = '@proveanything/smartlinks'

/** Every exported name reachable from one entry file: { values: ['ns.fn', …], types: ['Name', …] }. */
export function surfaceOf(entryFile, ts) {
  const program = ts.createProgram([entryFile], {
    noEmit: true, skipLibCheck: true, allowJs: false, target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.NodeJs, esModuleInterop: true,
  })
  const checker = program.getTypeChecker()
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(entryFile))
  if (!moduleSymbol) throw new Error(`${entryFile} exports nothing`)
  const values = new Set(), types = new Set(), seen = new Set()
  const walk = (symbol, prefix, depth) => {
    if (depth > 6) return
    for (let s of checker.getExportsOfModule(symbol)) {
      const name = s.getName()
      if (s.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s)
      const full = prefix ? `${prefix}.${name}` : name
      const f = s.flags
      if (f & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Enum | ts.SymbolFlags.Class)) types.add(full)
      if (f & (ts.SymbolFlags.Function | ts.SymbolFlags.Variable | ts.SymbolFlags.Class | ts.SymbolFlags.Enum)) values.add(full)
      if ((f & (ts.SymbolFlags.ValueModule | ts.SymbolFlags.NamespaceModule)) && !seen.has(full)) { seen.add(full); walk(s, full, depth + 1) }
    }
  }
  walk(moduleSymbol, '', 0)
  return { values: [...values].sort(), types: [...types].sort() }
}

/** Names SDK 2 has that SDK 3 neither has nor accounts for in the upgrade table. */
export function missingFrom({ sdk2, sdk3, changes }) {
  const accounted = new Set(changes.filter((c) => c.kind === 'renamed' || c.kind === 'removed').map((c) => c.name))
  // `product.get` is accounted for by its own entry, or by one for a namespace it sits in.
  const isAccounted = (name) => {
    const parts = name.split('.')
    for (let i = parts.length; i > 0; i--) if (accounted.has(parts.slice(0, i).join('.'))) return true
    return false
  }
  const has = { values: new Set(sdk3.values), types: new Set(sdk3.types) }
  return {
    values: sdk2.values.filter((n) => !has.values.has(n) && !isAccounted(n)),
    types: sdk2.types.filter((n) => !has.types.has(n) && !isAccounted(n)),
  }
}

export const readSavedNames = () => JSON.parse(readFileSync(NAMES, 'utf8'))
export const readChanges = () => JSON.parse(readFileSync(join(ROOT, 'upgrade', '3.json'), 'utf8')).changes
export const sdk3Surface = (ts) => surfaceOf(join(ROOT, 'src', 'index.ts'), ts)

const newer = (a, b) => { // is version a newer than b (plain x.y.z)
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0)
  return false
}

/** The newest 2.x on npm (pre-releases left out). */
function newestSdk2() {
  const out = JSON.parse(execSync(`npm view ${PACKAGE}@2 version --json`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }))
  const all = (Array.isArray(out) ? out : [out]).filter((v) => /^\d+\.\d+\.\d+$/.test(v))
  return all.reduce((best, v) => (newer(v, best) ? v : best), '0.0.0')
}

function namesFromNpm(version, ts) {
  const tmp = mkdtempSync(join(tmpdir(), 'sl-sdk2-'))
  try {
    execSync(`npm install ${PACKAGE}@${version} --prefix "${tmp}" --no-save --no-audit --no-fund --ignore-scripts --no-package-lock`, { stdio: ['ignore', 'pipe', 'pipe'] })
    const entry = join(tmp, 'node_modules', '@proveanything', 'smartlinks', 'dist', 'index.d.ts')
    if (!existsSync(entry)) throw new Error(`${PACKAGE}@${version} has no dist/index.d.ts`)
    return surfaceOf(entry, ts)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

function report(sdk2Version, gone) {
  const n = gone.values.length + gone.types.length
  if (!n) { console.log(`SDK 3 is level with SDK ${sdk2Version}: every name it exports is here or in upgrade/3.json.`); return 0 }
  console.log(`SDK ${sdk2Version} has ${n} name${n === 1 ? '' : 's'} that SDK 3 neither has nor accounts for:`)
  for (const v of gone.values) console.log(`  ${v}`)
  for (const t of gone.types) console.log(`  ${t}  (type)`)
  console.log('\nCarry each across from the SDK 2 change that added it (read the change: a new field or option')
  console.log('on something SDK 3 already has does not show here), or add it to upgrade/3.json as renamed or removed.')
  return 2
}

async function main() {
  const args = new Set(process.argv.slice(2))
  const ts = createRequire(import.meta.url)('typescript')
  let saved = existsSync(NAMES) ? readSavedNames() : null

  if (args.has('--refresh') || args.has('--latest')) {
    let latest
    try { latest = newestSdk2() } catch (e) {
      console.error(`Could not ask npm for the newest SDK 2 (${String(e.message).split('\n')[0]}).`)
      console.error('Without npm this can only compare the saved names: run it with no option.')
      return 1
    }
    if (args.has('--refresh')) {
      const names = namesFromNpm(latest, ts)
      saved = { sdk2: latest, values: names.values, types: names.types }
      writeFileSync(NAMES, JSON.stringify(saved, null, 1) + '\n')
      console.log(`Saved the names of SDK ${latest} (${names.values.length} functions and values, ${names.types.length} types).`)
    } else if (!saved || newer(latest, saved.sdk2)) {
      console.log(`SDK ${latest} is on npm; SDK 3 was last compared with ${saved ? `SDK ${saved.sdk2}` : 'nothing'}.`)
      console.log('Run `npm run sdk2:refresh`, carry across what it lists, then publish.')
      return 2
    }
  }
  if (!saved) { console.error('No saved SDK 2 names yet: run `npm run sdk2:refresh`.'); return 1 }
  return report(saved.sdk2, missingFrom({ sdk2: saved, sdk3: sdk3Surface(ts), changes: readChanges() }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code), (e) => { console.error(e); process.exit(1) })
}
