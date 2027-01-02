// smartlinks-doctor checks the mark on Studio's menu (docs/menu-marks.md), and knows the same change words for cards.

import { test } from 'node:test'
import assert from 'node:assert'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

function doctor(manifest: Record<string, unknown>): string {
  const dir = mkdtempSync(join(tmpdir(), 'sl-doctor-'))
  try {
    mkdirSync(join(dir, 'public'))
    writeFileSync(join(dir, 'public', 'app.manifest.json'), JSON.stringify({ meta: { appId: 'bookings', version: '1.0.0' }, ...manifest }))
    const r = spawnSync(process.execPath, [resolve(__dirname, '../scripts/doctor.mjs'), dir], { cwd: dir, encoding: 'utf8' })
    return `${r.stdout}${r.stderr}`
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
const functions = (visibility = 'admin') => ({ definitions: [{ name: 'count', trigger: { type: 'http' }, visibility }] })

test('a mark counted by an admin function passes', () => {
  const out = doctor({ functions: functions(), menuMark: { function: 'count', refresh: { on: ['bookings', 'cases', 'records:claim'] } } })
  assert.match(out, /menu mark.*counted by count/)
})

test('a mark that could never show says why', () => {
  assert.match(doctor({ menuMark: {} }), /menuMark needs a "function"/)
  assert.match(doctor({ functions: functions(), menuMark: { function: 'other' } }), /"other" isn't in functions\.definitions/)
  assert.match(doctor({ functions: functions('public'), menuMark: { function: 'count' } }), /must have visibility "admin"/)
  assert.match(doctor({ functions: functions(), menuMark: { function: 'count', refresh: { on: ['weather'] } } }), /refresh\.on "weather" isn't a change kind/)
})

test('a card may depend on bookings and cases', () => {
  const card = { id: 'b', title: 'Bookings', function: 'count', refresh: { on: ['bookings', 'cases'] } }
  const out = doctor({ functions: functions(), adminCards: { cards: [card] } })
  assert.doesNotMatch(out, /isn't a change kind/)
  assert.match(out, /admin cards/)
})
