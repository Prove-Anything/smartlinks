import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

// The docs are a tree an agent can walk (scripts/guides-index.mjs): llms.txt → docs/guides.md and
// docs/reference/index.md → one page. Every guide is in docs/guides.json with a one-line summary, the
// generated files are current, and no link in README.md, llms.txt or docs/ points at a missing file.

// The runner transpiles tests to CJS, which would turn import() into require(): keep it a real import.
const importESM = new Function('u', 'return import(u)') as (u: string) => Promise<any>
const root = path.resolve(__dirname, '..')
const lib = importESM(pathToFileURL(path.join(root, 'scripts/guides-index.mjs')).href)

describe('docs: guide index and links', () => {
  test('every guide is listed with a summary, and its namespaces have reference pages', async () => {
    const { problems } = (await lib).build()
    assert.deepEqual(problems, [])
  })

  test('docs/guides.md, llms.txt and the link line under each guide are current', async () => {
    const { files } = (await lib).build()
    const stale = Object.entries(files as Record<string, string>)
      .filter(([f, text]) => !fs.existsSync(path.join(root, f)) || fs.readFileSync(path.join(root, f), 'utf8') !== text)
      .map(([f]) => f)
    assert.deepEqual(stale, [], 'Run `npm run docs:guides`.')
  })

  test('no link in README.md, llms.txt or docs/ points at a missing file', async () => {
    assert.deepEqual((await lib).brokenLinks(), [])
  })

  test('the front door stays small', () => {
    assert.ok(fs.statSync(path.join(root, 'llms.txt')).size < 8 * 1024, 'llms.txt over 8 KB')
    assert.ok(fs.statSync(path.join(root, 'docs/guides.md')).size < 20 * 1024, 'docs/guides.md over 20 KB')
  })
})
