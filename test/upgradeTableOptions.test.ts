// An option the upgrade table calls gone is one SDK 3 really doesn't take. Where the table is wrong the tool
// lists a call that is already right, its check never passes, and an app's move to SDK 3 can't finish.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'

const table: { changes: Array<{ kind: string; name: string; paged?: boolean; optionsRemoved?: string[]; optionsAdded?: string[] }> } =
  JSON.parse(fs.readFileSync(path.resolve(__dirname, '../upgrade/3.json'), 'utf8'))
const lists = table.changes.filter((c) => c.kind === 'list')

describe('the upgrade table\'s list options', () => {
  it('no option is both gone and new', () => {
    assert.deepEqual(lists.flatMap((c) => (c.optionsRemoved ?? []).filter((o) => c.optionsAdded?.includes(o)).map((o) => `${c.name}: ${o}`)), [])
  })

  it('a paged list never calls limit or cursor gone', () => {
    assert.ok(lists.some((c) => c.paged), 'the table says which lists are paged')
    assert.deepEqual(lists.filter((c) => c.paged).flatMap((c) => (c.optionsRemoved ?? []).filter((o) => o === 'limit' || o === 'cursor').map((o) => `${c.name}: ${o}`)), [])
  })
})
