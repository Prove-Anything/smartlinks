#!/usr/bin/env node
// Two promises about how the SDK bundles, checked on the built dist/ (run by `npm run build`):
//
//  1. A whole-page app that bundles the SDK itself gets only what it uses. package.json's `sideEffects`
//     says which files run code when they load; every other file can be dropped when nothing uses it.
//     So an app that imports one namespace stays small.
//
//  2. A host keeps the whole SDK. Portal and Hub load SDK 3 with `import('@proveanything/smartlinks-v3')`
//     and hand the module to apps they don't know in advance, so nothing may be trimmed from it: every
//     export of dist/index.js must still be there when the module is bundled that way.
//
// Fails (exit 1) when either breaks. `--verbose` prints the sizes.
import { build } from 'esbuild'
import { gzipSync } from 'node:zlib'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const entry = path.join(root, 'dist', 'index.js').replace(/\\/g, '/')
// One namespace from the package root: with `sideEffects` right this is a few KB, without it nearly all.
const ONE_NAMESPACE_MAX_GZIP = 20 * 1024

const bundle = async (code, opts = {}) => {
  const out = await build({
    stdin: { contents: code, resolveDir: root, sourcefile: 'check.mjs', loader: 'js' },
    bundle: true, write: false, minify: true, format: 'esm', platform: 'browser', logLevel: 'silent',
    ...opts,
  })
  return out.outputFiles
}

const problems = []

// 1. One namespace, as a whole-page app would import it.
const [one] = await bundle(`import { products } from ${JSON.stringify(entry)}; console.log(products.get)`)
const oneGzip = gzipSync(one.contents).length
if (oneGzip > ONE_NAMESPACE_MAX_GZIP) {
  problems.push(`An app using only \`products\` bundles ${(oneGzip / 1024).toFixed(1)} KB (gzipped), over ${ONE_NAMESPACE_MAX_GZIP / 1024} KB: ` +
    'a file probably runs code when it loads and isn\'t listed in package.json "sideEffects", or a namespace imports the whole SDK.')
}

// 2. The whole module, as a host loads it: every export survives.
const dir = mkdtempSync(path.join(tmpdir(), 'sl-bundle-check-'))
try {
  const files = await bundle(`export const load = () => import(${JSON.stringify(entry)})`, { splitting: true, outdir: dir, write: false })
  for (const f of files) writeFileSync(f.path, f.contents)
  const hostCopy = await (await import(pathToFileURL(path.join(dir, 'stdin.js')).href)).load()
  const direct = await import(pathToFileURL(entry).href)
  const lost = Object.keys(direct).filter((k) => !(k in hostCopy))
  if (lost.length) problems.push(`A host's copy of the SDK lost ${lost.length} export(s): ${lost.slice(0, 12).join(', ')}${lost.length > 12 ? ', …' : ''}.`)
  if (process.argv.includes('--verbose')) {
    const whole = files.reduce((n, f) => n + gzipSync(f.contents).length, 0)
    console.log(`one namespace: ${(oneGzip / 1024).toFixed(1)} KB gzipped; host copy: ${(whole / 1024).toFixed(1)} KB gzipped, ${Object.keys(hostCopy).length} exports`)
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}

if (problems.length) {
  for (const p of problems) console.error(`bundle-check: ${p}`)
  process.exit(1)
}
console.log(`bundle-check: an app using one namespace bundles ${(oneGzip / 1024).toFixed(1)} KB gzipped; a host's copy keeps every export.`)
