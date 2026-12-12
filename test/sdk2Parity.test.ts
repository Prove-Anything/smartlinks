import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as ts from 'typescript'

// SDK 3 keeps level with SDK 2 (scripts/sdk2-parity.mjs). Each SDK 2 change is carried across by hand,
// so this fails when one was missed: every name in test/fixtures/sdk2-names.json (read from the
// published SDK 2 by `npm run sdk2:refresh`) is exported here too, or is in upgrade/3.json as renamed
// or removed. It compares names only: a new field on a type SDK 3 already has does not show.

// The runner transpiles tests to CJS, which would turn import() into require(): keep it a real import.
const importESM = new Function('u', 'return import(u)') as (u: string) => Promise<any>
const load = importESM(pathToFileURL(path.resolve(__dirname, '../scripts/sdk2-parity.mjs')).href)

describe('SDK 3 is level with SDK 2', () => {
  test('every name SDK 2 exports is in SDK 3 or in the upgrade table', async () => {
    const { missingFrom, readSavedNames, readChanges, sdk3Surface } = await load
    const sdk2 = readSavedNames()
    const gone = missingFrom({ sdk2, sdk3: sdk3Surface(ts), changes: readChanges() })
    assert.deepEqual(
      gone,
      { values: [], types: [] },
      `SDK ${sdk2.sdk2} has names SDK 3 neither has nor accounts for. Carry each across from the SDK 2 change that added it, or add it to upgrade/3.json as renamed or removed.`,
    )
  })

  test('the saved names are a real reading of SDK 2', async () => {
    const { readSavedNames } = await load
    const sdk2 = readSavedNames()
    assert.match(sdk2.sdk2, /^2\.\d+\.\d+$/)
    assert.ok(sdk2.values.length > 900 && sdk2.types.length > 1300, 'a short list means the package was not read')
    assert.ok(sdk2.values.includes('memberships.plans') && sdk2.types.includes('PlanSubscription'), 'nested functions and types are both read')
  })

  test('a missing function or type is reported; a renamed or removed one is not', async () => {
    const { missingFrom } = await load
    const gone = missingFrom({
      sdk2: { values: ['payments.admin.methods', 'product.get', 'old.thing', 'kept.fn', 'gone.ns.fn'], types: ['PaymentsApp', 'Membership', 'Kept'] },
      sdk3: { values: ['products.get', 'kept.fn'], types: ['PlanSubscription', 'Kept'] },
      changes: [
        { kind: 'renamed', name: 'product.get', to: 'products.get' },
        { kind: 'removed', name: 'old.thing' },
        { kind: 'removed', name: 'gone.ns' }, // a whole namespace
        { kind: 'renamed', name: 'Membership', to: 'PlanSubscription', what: 'type' },
        { kind: 'list', name: 'payments.admin.methods' }, // not a rename or a removal: does not account for it
      ],
    })
    assert.deepEqual(gone, { values: ['payments.admin.methods'], types: ['PaymentsApp'] })
  })
})
