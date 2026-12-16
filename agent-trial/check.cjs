#!/usr/bin/env node
// Type-checks each answer of one trial run, on its own terms: strict TypeScript against the SDK's built
// types (dist/, what is published), and no escapes (`any`, casts, ts-ignore). One line per task.
//
//   npm run build                                   so dist/ is the SDK you mean to test
//   node agent-trial/check.cjs agent-trial/runs/<run>
const { execFileSync } = require('child_process')
const fs = require('fs'), path = require('path')

const root = path.resolve(__dirname, '..')
const run = path.resolve(process.argv[2] || '')
const dir = path.join(run, 'answers')
if (!process.argv[2] || !fs.existsSync(dir)) { console.error('Usage: node agent-trial/check.cjs agent-trial/runs/<run>   (the run folder holds answers/taskNN.ts)'); process.exit(2) }
if (!fs.existsSync(path.join(root, 'dist', 'index.d.ts'))) { console.error('No dist/index.d.ts: run `npm run build` first.'); process.exit(2) }

const files = fs.readdirSync(dir).filter((f) => /^task\d+\.ts$/.test(f)).sort()
const config = path.join(run, '.check.tsconfig.json')
fs.writeFileSync(config, JSON.stringify({
  compilerOptions: {
    noEmit: true, strict: true, target: 'ES2022', module: 'ESNext', moduleResolution: 'node',
    lib: ['ES2022', 'DOM', 'DOM.Iterable'], skipLibCheck: true, types: [],
    baseUrl: '.', paths: { '@proveanything/smartlinks': [path.relative(run, path.join(root, 'dist', 'index.d.ts')).replace(/\\/g, '/')] },
  },
  files: files.map((f) => 'answers/' + f),
}, null, 1))
let output = ''
try { execFileSync(process.execPath, [path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', config, '--pretty', 'false'], { encoding: 'utf8', stdio: 'pipe' }) }
catch (e) { output = String(e.stdout || e.message) }
finally { fs.rmSync(config, { force: true }) }

const results = {}
let pass = 0
for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8')
  const escapes = src.match(/\bas any\b|: any\b|<any>|@ts-ignore|@ts-expect-error|as unknown as/g) || []
  const errors = output.split(/\r?\n/).filter((l) => l.replace(/\\/g, '/').includes('answers/' + f + '(') && /error TS/.test(l))
  const ok = errors.length === 0 && escapes.length === 0
  if (ok) pass++
  results[f] = { ok, escapes, errors }
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + f + (escapes.length ? '  [' + escapes.join(', ') + ']' : ''))
  for (const e of errors.slice(0, 6)) console.log('     ' + e.slice(0, 260))
}
const other = output.split(/\r?\n/).filter((l) => /error TS/.test(l) && !/answers[\\/]task\d+\.ts\(/.test(l))
for (const e of other.slice(0, 5)) console.log('NOT AN ANSWER: ' + e.slice(0, 260))
console.log(`\n${pass} of ${files.length} type-check first time`)
fs.writeFileSync(path.join(run, 'results.json'), JSON.stringify(results, null, 1) + '\n')
process.exit(pass === files.length && !other.length ? 0 : 1)
