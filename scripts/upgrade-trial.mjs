#!/usr/bin/env node
// =============================================================================
// The upgrade trial: real SDK 2 apps, moved to this SDK in one go by smartlinks-upgrade, then type-checked.
//
// The tool's own tests (test/upgradeScript.test.ts) say what it does with code written for the test. This
// says what it does with code nobody wrote for it: each app in upgrade-trial/apps.json that is checked out
// beside this repository is planned in memory (nothing is written, copied or installed) and type-checked as
// if this SDK were installed in it. Two numbers per app:
//
//   before   type errors with the new SDK and the app's code untouched
//   after    type errors once the tool's automatic changes are in place: what is left for a person
//
// upgrade-trial/baseline.json keeps the last agreed numbers. `after` may only go down: a change to the SDK
// or the tool that leaves more for a person fails here, for the same app at the same commit.
//
//   node scripts/upgrade-trial.mjs            # run, compare with the baseline; exits 1 if an app got worse
//   node scripts/upgrade-trial.mjs --update   # run, then write the numbers as the new baseline
//   node scripts/upgrade-trial.mjs --only smartlinks-app-example
//   node scripts/upgrade-trial.mjs --errors   # also print each error left
//
// Not part of `npm test`: it needs the apps checked out with their packages installed, and takes minutes.
// Run it before a release that changes the SDK's surface or the tool (npm run upgrade:trial).
// =============================================================================

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { upgradeApp, loadTable, loadTypeScript } from './lib/upgrade.mjs'
import { typedFixes } from './lib/upgrade-types.mjs'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const flag = (n) => args.includes(n)
const value = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null }

const apps = JSON.parse(fs.readFileSync(path.join(root, 'upgrade-trial', 'apps.json'), 'utf8')).apps
const baselinePath = path.join(root, 'upgrade-trial', 'baseline.json')
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : { apps: {} }
// This SDK's types as they are now: the source, so the trial never checks against a stale build.
const sdkTypes = path.join(root, 'src', 'index.ts')
const table = loadTable('3')

const commitOf = (dir) => { try { return execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return null } }

const results = {}
let worse = 0
for (const app of apps) {
  if (value('--only') && value('--only') !== app.name) continue
  // --beside <folder>: the apps are beside that folder, not this one (a second checkout of this repository).
  const dir = path.resolve(value('--beside') || root, app.dir)
  if (!fs.existsSync(path.join(dir, 'node_modules'))) { console.log(`${app.name}: not here (${app.dir}, with its packages installed): left out`); continue }
  const ts = loadTypeScript(dir)
  const t0 = Date.now()
  const untouched = typedFixes({ ts, appDir: dir, table, sdkTypes, mend: false })
  if (!untouched.ran) { console.log(`${app.name}: could not be type-checked: ${untouched.why}`); continue }
  const plan = upgradeApp({ dir, major: '3', write: false, sdkTypes })
  const now = { commit: commitOf(dir), before: untouched.errorsLeft, after: plan.typed.errorsLeft, typedFixes: plan.typed.fixes.length }
  results[app.name] = now
  const was = baseline.apps[app.name]
  let verdict = 'new: no baseline yet'
  if (was && was.commit !== now.commit) verdict = `the app moved (${was.commit} → ${now.commit}): baseline was ${was.after}, not compared`
  else if (was && now.after > was.after) { verdict = `WORSE: ${was.after} → ${now.after}`; worse++ }
  else if (was && now.after < was.after) verdict = `better: ${was.after} → ${now.after}`
  else if (was) verdict = 'as the baseline'
  console.log(`${app.name}: ${now.before} errors untouched, ${now.after} after the tool (${now.typedFixes} found by the type-check); ${verdict}  [${Math.round((Date.now() - t0) / 1000)}s]`)
  if (flag('--errors')) for (const line of plan.typed.left) console.log('    ' + line)
}

const total = (k) => Object.values(results).reduce((n, r) => n + (r[k] || 0), 0)
console.log(`\n${Object.keys(results).length} apps: ${total('before')} errors untouched, ${total('after')} after the tool`)

if (flag('--update')) {
  const next = { about: 'Written by scripts/upgrade-trial.mjs --update: type errors per app with this SDK, untouched and after smartlinks-upgrade. `after` may only go down.', sdk: JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version, apps: { ...baseline.apps, ...results } }
  fs.writeFileSync(baselinePath, JSON.stringify(next, null, 2) + '\n')
  console.log('Baseline written.')
} else if (worse) {
  console.error(`\n${worse} app${worse === 1 ? '' : 's'} got worse: the tool leaves more for a person than it did. Mend it, or agree the new numbers with --update.`)
  process.exit(1)
}
