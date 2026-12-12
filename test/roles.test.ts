// Roles: the fixed list an app's manifest `provides` from, and the doctor's checks on embedding by role.

import { test } from 'node:test'
import assert from 'node:assert'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { APP_ROLES, APP_ROLE_INFO, appRoleFamily, isAppRole } from '../src/types/roles'

test('the published roles start with the four membership roles', () => {
  assert.deepEqual(APP_ROLES, ['membership.status', 'membership.join', 'membership.gate', 'membership.manage'])
  for (const r of APP_ROLES) assert.ok(APP_ROLE_INFO[r].shows.length > 10, `${r} says what it shows`)
})

test('isAppRole accepts only published names', () => {
  assert.equal(isAppRole('membership.join'), true)
  assert.equal(isAppRole('membership.anything'), false)
  assert.equal(isAppRole('toString'), false)
  assert.equal(isAppRole(undefined), false)
})

test('a role belongs to a family: the business picks one app per family', () => {
  assert.equal(appRoleFamily('membership.gate'), 'membership')
  assert.equal(appRoleFamily('loose'), 'loose')
})

// The doctor reads the shared-dependency contract from dist/; skip when the SDK hasn't been built.
const doctor = resolve(__dirname, '../scripts/doctor.mjs')
const built = existsSync(resolve(__dirname, '../dist/shared-dependencies.js'))

function runDoctor(manifest: object, source: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'sl-roles-'))
  try {
    mkdirSync(join(dir, 'src'))
    writeFileSync(join(dir, 'app.manifest.json'), JSON.stringify(manifest))
    writeFileSync(join(dir, 'src', 'Widget.tsx'), source)
    try {
      return execFileSync(process.execPath, [doctor, dir], { encoding: 'utf8' })
    } catch (e: any) {
      return String(e.stdout || '') + String(e.stderr || '')
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('doctor: unknown roles, a fixed memberships app id, and provided roles with no component', { skip: !built && 'SDK not built' }, () => {
  const out = runDoctor(
    {
      meta: { appId: 'acme--club', name: 'Club', version: '1.0.0' },
      provides: ['membership.join', 'membership.status', 'club.vip'],
      widgets: { files: { js: { umd: 'dist/w.umd.js' } }, components: [{ name: 'Join', role: 'membership.join' }] },
    },
    'export const W = ({ EmbeddedWidget }) => <><EmbeddedWidget role="membership.joins" /><EmbeddedWidget appId="memberships" /></>',
  )
  assert.match(out, /membership\.joins isn't a published role/)
  assert.match(out, /appId="memberships" only ever shows our Memberships app/)
  assert.match(out, /club\.vip, which isn't a published role/)
  assert.match(out, /"provides" membership\.status, but no widgets\.components\[\] entry has that "role"/)
})

test('doctor: a correct provider and a correct role embed pass', { skip: !built && 'SDK not built' }, () => {
  const out = runDoctor(
    {
      meta: { appId: 'acme--club', name: 'Club', version: '1.0.0' },
      provides: ['membership.join'],
      widgets: { files: { js: { umd: 'dist/w.umd.js' } }, components: [{ name: 'Join', role: 'membership.join' }] },
    },
    'export const W = ({ EmbeddedWidget }) => <EmbeddedWidget role="membership.gate" />',
  )
  assert.match(out, /roles provided/)
  assert.doesNotMatch(out, /isn't a published role|no widgets\.components/)
})
