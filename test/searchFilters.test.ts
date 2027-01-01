// Every filter the server's searches read is in the SDK's type for that search.
//
// The searches take their filters inside `filter` (sent as `query`), where a missing one hides: an app that
// needs it casts its options, and the type-check then sees nothing of the call. Found when the first real app
// moved to SDK 3: it narrows products by `schemaType`, which the server reads and the type left out.
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as ts from 'typescript'

const root = path.resolve(__dirname, '..')
const lists: Array<{ method: string; path: string; params?: string[]; words?: { q?: string; orderBy?: { to: string }; ranges?: Record<string, { gte?: string; lte?: string }> } }> =
  JSON.parse(fs.readFileSync(path.join(root, 'test/fixtures/api-lists.json'), 'utf8')).lists
  ?? JSON.parse(fs.readFileSync(path.join(root, 'test/fixtures/api-lists.json'), 'utf8'))

/** Read by the server but not offered, each for a reason. */
const LEFT_OUT: Record<string, string> = {
  ids: 'a second word for productIds',
  custom: 'the server says it does not support it (meta.unsupportedFilters)',
  hasClaims: 'the server says it does not support it (meta.unsupportedFilters)',
  includeDeleted: 'beside `filter`, not in it',
  sort: 'orderBy', sortBy: 'orderBy', sortOrder: 'orderBy',
}

const SEARCHES = [
  { file: 'src/types/product.ts', type: 'ProductSearchOptions', path: '/collection/:collectionId/products/search' },
  { file: 'src/types/facets.ts', type: 'FacetCountsInput', path: '/collection/:collectionId/facets/query' },
  { file: 'src/types/order.ts', type: 'OrderSearchOptions', path: '/collection/:collectionId/orders/search' },
]

describe('the filters of a search', () => {
  const program = ts.createProgram(SEARCHES.map((s) => path.join(root, s.file)), { noEmit: true, strict: true, skipLibCheck: true, moduleResolution: ts.ModuleResolutionKind.NodeJs })
  const checker = program.getTypeChecker()

  const offered = (file: string, name: string): Set<string> => {
    const source = program.getSourceFile(path.join(root, file))!
    const node = source.statements.find((n): n is ts.InterfaceDeclaration => ts.isInterfaceDeclaration(n) && n.name.text === name)
    assert.ok(node, `${name} is in ${file}`)
    const filter = checker.getTypeAtLocation(node).getProperty('filter')
    assert.ok(filter, `${name} has a filter`)
    const type = checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(filter, node))
    return new Set(checker.getPropertiesOfType(type).map((p) => p.name))
  }

  for (const s of SEARCHES) {
    it(`${s.type}.filter has every filter the server reads`, () => {
      const routes = lists.filter((l) => l.method === 'POST' && l.path.endsWith(s.path))
      assert.ok(routes.length, `${s.path} is in the server's list table`)
      const has = offered(s.file, s.type)
      for (const r of routes) {
        const asWords = new Set([r.words?.q, r.words?.orderBy?.to, ...Object.values(r.words?.ranges ?? {}).flatMap((x) => [x.gte, x.lte])])
        const read = (r.params ?? []).filter((p) => p.startsWith('query.') && !p.endsWith('.*') && !asWords.has(p)).map((p) => p.slice('query.'.length))
        assert.deepEqual(read.filter((p) => !has.has(p) && !LEFT_OUT[p]), [], `${r.path} reads filters ${s.type} doesn't have`)
      }
    })
  }
})
