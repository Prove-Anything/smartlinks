// smartlinks-doctor warns when the admin UI kit is in what a customer loads (scripts/lib/admin-kit.mjs).

import { test } from 'node:test'
import assert from 'node:assert'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'

type Found = { surface: string; file: string | null; way: string[]; brings: string[] }
type Result = { checked: string[]; unbuilt: string[]; found: Found[] }
const importESM = new Function('u', 'return import(u)') as (u: string) => Promise<{
  adminKitInCustomerCode(appDir: string, manifest: unknown): Result
  realImportsOf(source: string): { spec: string; names: string[]; lazy: boolean }[]
}>
const load = importESM(pathToFileURL(resolve(__dirname, '../scripts/lib/admin-kit.mjs')).href)

const KIT = '@proveanything/smartlinks-utils-ui'
// What a minifier leaves of each kit piece: short names, the phrases as they were.
const PICKER = 'function q(e){return j("p",{children:"Drop your pictures here"})}'
const STAMP = `console.warn("[${KIT}] Stylesheet not detected.")`
const PLAIN = 'function a(){return "Hello there, customer"}'

const MANIFEST = {
  meta: { appId: 'demo', moduleFormat: 'umd' },
  widgets: { files: { js: { umd: 'widgets-1.umd.js' } } },
  containers: { files: { js: { umd: 'containers-1.umd.js' } } },
  executor: { files: { js: { umd: 'executor-1.umd.js' } } },
}

// A built app with the kit installed and nothing of it on the customer side. Each test changes what it is about.
const CLEAN: Record<string, string> = {
  'package.json': '{"name":"demo"}',
  'index.html': '<script type="module" src="/src/main.tsx"></script>',
  'admin.html': '<script type="module" src="/src/admin-main.tsx"></script>',
  'src/main.tsx': "import { PublicApp } from './PublicApp'\nPublicApp()",
  'src/PublicApp.tsx': 'export const PublicApp = () => null',
  'src/admin-main.tsx': `import '${KIT}/styles.css'\nimport { AdminPage } from './AdminPage'\nAdminPage()`,
  'src/AdminPage.tsx': `import { Picker } from '${KIT}/picker'\nexport const AdminPage = () => <Picker />`,
  'src/widgets/index.ts': 'export const Card = () => null',
  'src/containers/index.ts': 'export const Panel = () => null',
  'src/executor/index.ts': 'export const getSEO = () => null',
  'dist/app.manifest.json': JSON.stringify(MANIFEST),
  'dist/index.html': '<script type="module" crossorigin src="./assets/main-1.js"></script>',
  'dist/assets/main-1.js': `${PLAIN};const l=()=>import("./AdminPage-1.js");`,
  'dist/assets/AdminPage-1.js': `${PICKER};${STAMP}`,
  'dist/widgets-1.umd.js': PLAIN,
  'dist/containers-1.umd.js': PLAIN,
  'dist/executor-1.umd.js': PLAIN,
  [`node_modules/${KIT}/package.json`]: JSON.stringify({
    exports: { '.': { import: './dist/index.js' }, './styles.css': './dist/index.css', './picker': { import: './dist/picker.js' } },
  }),
  [`node_modules/${KIT}/dist/index.js`]: "export { Picker } from './chunk-A.js';\nexport { resolveIt } from './chunk-B.js';\n",
  [`node_modules/${KIT}/dist/picker.js`]: "export { Picker } from '../dist/chunk-A.js';\n",
  [`node_modules/${KIT}/dist/chunk-A.js`]: 'function Inner() {\n  return jsx("p", { children: "Drop your pictures here" });\n}\nfunction Picker() {\n  return jsx(Inner, {});\n}\n\nexport { Picker };\n',
  [`node_modules/${KIT}/dist/chunk-B.js`]: "import { assertStylesLoaded } from './chunk-C.js';\n\nfunction resolveIt(link) {\n  return link.url;\n}\nassertStylesLoaded();\n\nexport { resolveIt };\n",
  [`node_modules/${KIT}/dist/chunk-C.js`]: `function assertStylesLoaded() {\n  console.warn("[${KIT}] Stylesheet not detected.");\n}\n\nexport { assertStylesLoaded };\n`,
}

async function withApp<T>(changes: Record<string, string | null>, run: (dir: string) => T | Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'sl-admin-kit-'))
  try {
    for (const [path, text] of Object.entries({ ...CLEAN, ...changes })) {
      if (text === null) continue
      mkdirSync(dirname(join(dir, path)), { recursive: true })
      writeFileSync(join(dir, path), text)
    }
    return await run(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const check = async (changes: Record<string, string | null>, manifest: unknown = MANIFEST) => {
  const { adminKitInCustomerCode } = await load
  return withApp(changes, (dir) => adminKitInCustomerCode(dir, manifest))
}
const brief = (r: Result) => r.found.map((f) => [f.surface, f.file, f.brings])

test('a clean app: every customer surface checked, nothing found, a lazy admin screen is fine', async () => {
  const r = await check({
    'src/PublicApp.tsx': "const Admin = lazy(() => import('./AdminPage'))\nexport const PublicApp = () => <Admin />",
  })
  assert.deepEqual(r, { checked: ['widgets', 'containers', 'executor', 'public page'], unbuilt: [], found: [] })
})

test('fires for a widget bundle and names the file and the way to it', async () => {
  const r = await check({
    'src/widgets/index.ts': "export { Card } from '@/parts/Card'",
    'src/parts/Card.tsx': `import { Picker } from '${KIT}/picker'\nexport const Card = () => <Picker />`,
    'dist/widgets-1.umd.js': `${PLAIN};${PICKER}`,
  })
  assert.deepEqual(r.found, [{ surface: 'widgets', file: 'src/parts/Card.tsx', way: ['src/widgets/index.ts', 'src/parts/Card.tsx'], brings: ['Picker'] }])
})

test('fires for a container bundle by the kit\'s own stamp, when the piece has no phrase of its own', async () => {
  const r = await check({
    'src/containers/index.ts': `import { resolveIt } from '${KIT}'\nexport const Panel = () => resolveIt({})`,
    'dist/containers-1.umd.js': `${PLAIN};${STAMP}`,
  })
  assert.deepEqual(brief(r), [['containers', 'src/containers/index.ts', ['resolveIt']]])
})

test('fires for an executor bundle, and looks in the chunks an ESM bundle loads', async () => {
  const manifest = { ...MANIFEST, executor: { files: { js: { esm: 'executor-1.esm.js' } } } }
  const r = await check({
    'src/executor/index.ts': `import { Picker } from '${KIT}'\nexport const getSEO = () => Picker`,
    'dist/executor-1.esm.js': 'import{q}from"./chunk-9.js";export const getSEO=()=>q;',
    'dist/chunk-9.js': `${PICKER};export{q}`,
  }, manifest)
  assert.deepEqual(brief(r), [['executor', 'src/executor/index.ts', ['Picker']]])
})

test('fires for a public page that loads an admin screen at start-up', async () => {
  const r = await check({
    'src/PublicApp.tsx': "import { AdminPage } from './AdminPage'\nexport const PublicApp = () => <AdminPage />",
    'dist/assets/main-1.js': `import{A}from"./AdminPage-1.js";${PLAIN}`,
  })
  assert.deepEqual(brief(r), [['public page', 'src/AdminPage.tsx', ['Picker']]])
})

test('fires for the kit\'s stylesheet on a public page, directly or through the app\'s own CSS', async () => {
  const direct = await check({ 'src/main.tsx': `import '${KIT}/styles.css'` })
  assert.deepEqual(brief(direct), [['public page', 'src/main.tsx', ['styles.css']]])
  const viaCss = await check({ 'src/main.tsx': "import './index.css'", 'src/index.css': `@import "${KIT}/styles.css" layer(components);` })
  assert.deepEqual(brief(viaCss), [['public page', 'src/index.css', ['styles.css']]])
})

test('silent for type-only imports', async () => {
  const r = await check({
    'src/widgets/index.ts': `import type { Target } from '${KIT}'\nimport { type Other } from '${KIT}/picker'\nexport type { Target } from '${KIT}'\nexport const Card = (t: Target & Other & import('${KIT}').Third) => t`,
  })
  assert.deepEqual(r.found, [])
  assert.deepEqual(r.unbuilt, [])
})

test('silent when a shared index file reaches the kit but the build dropped it', async () => {
  const r = await check({
    'src/widgets/index.ts': "export { Card } from '../shared'",
    'src/shared/index.ts': "export { Card } from './Card'\nexport { AdminPage } from '../AdminPage'",
    'src/shared/Card.tsx': 'export const Card = () => null',
  })
  assert.deepEqual(r.found, [])
})

test('silent when the bundle has the same phrase because the app says it itself', async () => {
  const r = await check({
    'src/widgets/index.ts': "import words from './en.json'\nexport { AdminPage } from '../AdminPage'\nexport const Card = () => words",
    'src/widgets/en.json': '{"drop":"Drop your pictures here"}',
    'dist/widgets-1.umd.js': 'const w={drop:"Drop your pictures here"}',
  })
  assert.deepEqual(r.found, [])
})

test('a public page carries its own SDK: wording the two share counts only when there is a copy too many', async () => {
  const app = {
    'src/PublicApp.tsx': `import { Picker } from '${KIT}'\nexport const PublicApp = () => <Picker />`,
    'node_modules/@proveanything/smartlinks/dist/deep/er.js': 'export const s = "Drop your pictures here"',
  }
  assert.deepEqual((await check({ ...app, 'dist/assets/main-1.js': PICKER })).found, [])
  assert.deepEqual(brief(await check({ ...app, 'dist/assets/main-1.js': `${PICKER};const s="Drop your pictures here"` })), [['public page', 'src/PublicApp.tsx', ['Picker']]])
})

test('silent for an admin-only app: its one page is the admin', async () => {
  const mounted = "import { AdminPage } from './AdminPage'\nAdminPage()"
  const own = await check({ 'admin.html': null, 'src/admin-main.tsx': null, 'src/main.tsx': mounted, 'dist/assets/main-1.js': PICKER }, { meta: {} })
  assert.deepEqual(own, { checked: [], unbuilt: [], found: [] })
  // index.html that runs src/admin-main.tsx is the same thing
  const shared = await check({ 'admin.html': null, 'index.html': CLEAN['admin.html'], 'dist/assets/main-1.js': PICKER }, { meta: {} })
  assert.deepEqual(shared, { checked: [], unbuilt: [], found: [] })
})

test('says it could not check, rather than guess, before a build', async () => {
  const r = await check({ 'src/widgets/index.ts': `export { Picker } from '${KIT}'`, 'dist/widgets-1.umd.js': null })
  assert.deepEqual(r.found, [])
  assert.deepEqual(r.unbuilt, ['widgets'])
})

test('reads imports as the compiler does', async () => {
  const { realImportsOf } = await load
  const seen = (code: string) => realImportsOf(code).map((i) => `${i.spec}|${i.names.join(',')}${i.lazy ? '|lazy' : ''}`)
  assert.deepEqual(seen("import A, { b as c,\n  type D,\n  e } from 'x'\nimport * as N from 'y'\nexport * from 'z'\nimport 'effect'"),
    ['x|b,e,default', 'y|*', 'z|*', 'effect|'])
  assert.deepEqual(seen("// import a from 'x'\n/* import b from 'y' */\nconst g = 'src/**/*.ts'\nimport c from 'z'"), ['z|default'])
  assert.deepEqual(seen("type T = typeof import('x')\nconst p = import('y')"), ['y|*|lazy'])
})

// The command itself, as an app's build runs it. It reads dist/ for the contract, so it needs the SDK built.
const built = existsSync(resolve(__dirname, '../dist/shared-dependencies.js'))
test('the doctor warns, passes the build, and only sends an SDK 3 app to the SDK 3 package', { skip: !built && 'the SDK is not built' }, async () => {
  const { version } = require('../package.json')
  const files = {
    'src/widgets/index.ts': `export { Picker } from '${KIT}'`,
    'dist/widgets-1.umd.js': PICKER,
  }
  await withApp(files, (dir) => {
    // some apps hand the doctor their dist folder
    for (const target of [dir, join(dir, 'dist')]) {
      const run = spawnSync(process.execPath, [resolve(__dirname, '../scripts/doctor.mjs'), target], { encoding: 'utf8' })
      assert.equal(run.status, 0, run.stdout + run.stderr)
      assert.match(run.stdout, /⚠ the widgets bundle contains the admin UI kit .* Brought in by src\/widgets\/index\.ts \(Picker\)/)
      assert.equal(run.stdout.includes('@proveanything/smartlinks-ui;') || run.stdout.includes('@proveanything/smartlinks-ui '), parseInt(version, 10) >= 3)
    }
  })
  await withApp({}, (dir) => {
    const run = spawnSync(process.execPath, [resolve(__dirname, '../scripts/doctor.mjs'), dir], { encoding: 'utf8' })
    assert.equal(run.status, 0, run.stdout + run.stderr)
    assert.match(run.stdout, /✓.*admin UI kit.*not in widgets, containers, executor, public page/)
  })
})
