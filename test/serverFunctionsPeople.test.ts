import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createFunctionTestContext, createFunctionTestMemory } from '../src/testing'
import type { ServerFunctionSl } from '../src/types/appManifest'

const ctxFor = (capabilities: string[], authority: 'caller' | 'collection' = 'collection', more: any = {}) =>
  createFunctionTestContext({ def: { capabilities, authority, trigger: { type: 'http' } } as any, ...more })
const refused = (code: string, capability?: string) => (e: any) => e.code === code && (!capability || e.capability === capability)

// Every call of steps 1 and 2, with the permission it asks for, as the platform's own table says
// (prove server/services/functions/surface.js). 'any': a function running as its caller may use it too.
const CALLS: Array<[string, string, 'any' | 'collection']> = [
  ...['get', 'list', 'search', 'lookup', 'query', 'queryFields'].map((m) => [`contacts.${m}`, 'allcontacts:read', 'collection'] as [string, string, 'collection']),
  ...['create', 'update', 'remove'].map((m) => [`contacts.${m}`, 'allcontacts:write', 'collection'] as [string, string, 'collection']),
  ['companies.query', 'companies:read', 'collection'], ['companies.queryFields', 'companies:read', 'collection'], ['companies.suggestions', 'allcontacts:read', 'collection'],
  ...['list', 'get', 'ofUser', 'history'].map((m) => [`userGroups.${m}`, 'usergroups:read', 'collection'] as [string, string, 'collection']),
  ['userGroups.addMember', 'usergroups:write', 'collection'], ['userGroups.removeMember', 'usergroups:write', 'collection'],
  ['comms.preferences', 'consent:read', 'collection'], ['comms.channels', 'consent:read', 'collection'],
  ['team.notify', 'team:write', 'any'],
  ...['get', 'query', 'entries', 'aggregate', 'summary'].map((m) => [`cases.${m}`, 'cases:read', 'collection'] as [string, string, 'collection']),
  ...['create', 'update', 'addEntry'].map((m) => [`cases.${m}`, 'cases:write', 'collection'] as [string, string, 'collection']),
  ['cases.erase', 'cases:erase', 'collection'],
  ['threads.get', 'threads:read', 'any'], ['threads.list', 'threads:read', 'any'],
  ...['create', 'update', 'reply', 'removeReply'].map((m) => [`threads.${m}`, 'threads:write', 'any'] as [string, string, 'any']),
  ...['query', 'queryFields', 'aggregate'].map((m) => [`threads.${m}`, 'threads:read', 'collection'] as [string, string, 'collection']),
  ['threads.remove', 'threads:write', 'collection'],
  ...['query', 'queryFields', 'about'].map((m) => [`conversations.${m}`, 'conversations:read', 'collection'] as [string, string, 'collection']),
  ...['mine', 'open', 'download'].map((m) => [`assets.shares.${m}`, 'assetshares:read', 'any'] as [string, string, 'any']),
  ...['list', 'get'].map((m) => [`assets.shares.${m}`, 'assetshares:read', 'collection'] as [string, string, 'collection']),
  ...['create', 'update', 'revoke'].map((m) => [`assets.shares.${m}`, 'assetshares:write', 'collection'] as [string, string, 'collection']),
  ['replies.get', 'replies:read', 'collection'], ['replies.list', 'replies:read', 'collection'],
]
const call = (ctx: any, name: string) => name.split('.').reduce((at: any, part) => at[part], ctx.sl)('x', 'y')

test('each call asks for its own permission, and collection authority where the platform does', async () => {
  for (const [name, needs, authority] of CALLS) {
    await assert.rejects(() => call(ctxFor([]), name), refused('CAPABILITY_DENIED', `sl:${needs}`), name)
    await assert.doesNotReject(() => call(ctxFor([`sl:${needs}`]), name), name)
    const asCaller = () => call(ctxFor([`sl:${needs}`], 'caller'), name)
    if (authority === 'any') await assert.doesNotReject(asCaller, name)
    else await assert.rejects(asCaller, refused('NEEDS_COLLECTION_AUTHORITY'), name)
  }
})

test('the older contacts permission does not open every contact, and write does not include erase', async () => {
  await assert.rejects(() => call(ctxFor(['sl:contacts:write']), 'contacts.get'), refused('CAPABILITY_DENIED', 'sl:allcontacts:read'))
  await assert.rejects(() => call(ctxFor(['sl:cases:write']), 'cases.erase'), refused('CAPABILITY_DENIED', 'sl:cases:erase'))
})

test('a query that brings in a linked thing needs that thing\'s permission', async () => {
  const q = { expand: { contact: true } } as any
  await assert.rejects(() => ctxFor(['sl:threads:read']).sl.threads.query(q), refused('CAPABILITY_DENIED', 'sl:allcontacts:read'))
  await assert.rejects(() => ctxFor(['sl:conversations:read']).sl.conversations.query(q), refused('CAPABILITY_DENIED', 'sl:allcontacts:read'))
  await assert.doesNotReject(() => ctxFor(['sl:threads:read', 'sl:allcontacts:read']).sl.threads.query(q))
  await assert.rejects(() => ctxFor(['sl:allcontacts:read']).sl.contacts.query({ expand: { company: true } } as any), refused('CAPABILITY_DENIED', 'sl:companies:read'))
})

test('opening a file from a reply also needs the files permission', async () => {
  await assert.rejects(() => ctxFor(['sl:replies:read']).sl.replies.file('m1', 0), refused('CAPABILITY_DENIED', 'sl:files:write'))
  const ctx = ctxFor(['sl:replies:read', 'sl:files:write'], 'collection', { sl: { replies: { file: async (id: string, i: number) => ({ id: `${id}-${i}` }) } } })
  assert.deepEqual(await ctx.sl.replies.file('m1', 0), { id: 'm1-0' })
})

test('your own stand-ins are called, and a message to staff is sent when there is none', async () => {
  const ctx = ctxFor(['sl:allcontacts:read', 'sl:team:write'], 'collection', { sl: { contacts: { get: async (id: string) => ({ id, firstName: 'Ana' }) } } })
  assert.equal((await ctx.sl.contacts.get('c1'))!.firstName, 'Ana')
  assert.deepEqual(await ctx.sl.team.notify({ message: { subject: 'Low stock', body: 'Order more' } }), { ok: true, sent: 1 })
})

test('a case save passes ifRev and its entries as the third argument, and an erase what to keep', async () => {
  const calls: any[] = []
  const keep = (name: string) => async (...args: any[]) => { calls.push([name, ...args]); return { id: 'k1', rev: 5 } }
  const ctx = ctxFor(['sl:cases:write', 'sl:cases:erase'], 'collection', { sl: { cases: { update: keep('update'), erase: keep('erase'), query: keep('query') } } })
  await ctx.sl.cases.update('k1', { status: 'closed' }, { ifRev: 4, entries: [{ kind: 'update', text: 'Done', key: 'done-1', byType: 'staff' }] })
  await ctx.sl.cases.erase('k1', { keep: { admin: { outcome: 'repaired' } }, ifRev: 5 })
  await ctx.sl.cases.query({ adminFilter: { coverStatus: 'in' }, q: 'kt-5', qFields: 'ref,data.serial' })
  assert.deepEqual(calls, [
    ['update', 'k1', { status: 'closed' }, { ifRev: 4, entries: [{ kind: 'update', text: 'Done', key: 'done-1', byType: 'staff' }] }],
    ['erase', 'k1', { keep: { admin: { outcome: 'repaired' } }, ifRev: 5 }],
    ['query', { adminFilter: { coverStatus: 'in' }, q: 'kt-5', qFields: 'ref,data.serial' }],
  ])
})

test('an answer by text or WhatsApp comes back to the app too', async () => {
  const memory = createFunctionTestMemory()
  const ctx = ctxFor(['sl:messages:write', 'sl:replies:read'], 'collection', { memory })
  for (const [channel, repliesTo] of [['sms', 'app'], ['whatsapp', 'app'], ['push', null]] as const) {
    const out: any = await ctx.sl.messages.send({ contactId: 'c1', channel, message: { body: 'Hi' } as any, about: { type: 'post', id: 'p1' }, replies: 'app' })
    assert.equal(out.repliesTo, repliesTo, channel)
  }
})

// Compiled, never run: the types say what a function author writes.
export async function typesOnly(sl: ServerFunctionSl) {
  const c = await sl.contacts.lookup({ email: 'ana@example.com' })
  if (c) await sl.contacts.update(c.id, { tags: ['vip'], notes: null })
  const t = await sl.threads.create({ title: 'Hello', body: { text: 'Hi' }, firstReply: { text: 'First' } })
  await sl.threads.reply(t.id, { text: 'Me too' })
  const page = await sl.threads.list({ visibility: 'public', limit: 20 })
  const seen: string | null = page.nextCursor
  const said = await sl.conversations.about({ type: 'repair', id: 'r1' })
  const words: string | null = said.items[0].text
  const r = (await sl.replies.list({ type: 'repair', id: 'r1' })).items[0]
  const channel: 'email' | 'sms' | 'whatsapp' = r.channel
  const made = await sl.cases.create({ category: 'repair', once: 'form-1' })
  await sl.cases.update(made.id, { status: 'closed' }, { ifRev: made.rev, entries: [{ kind: 'note', text: 'Done', key: 'done-1' }] })
  // @ts-expect-error ifRev goes in the third argument: among the fields the platform ignores it
  await sl.cases.update(made.id, { status: 'closed', ifRev: made.rev })
  await sl.cases.addEntry(made.id, { kind: 'update', text: 'On its way', key: 'mail-1', byType: 'staff' })
  const late = await sl.cases.query({ overdue: true, dueAt: { lte: '2027-01-05T00:00:00Z' }, dataFilter: { item: 'Kettle' }, ownerFilter: { name: ['Ann', 'Bo'] }, adminFilter: { coverStatus: 'in' }, q: 'kt', qFields: 'ref', orderBy: 'dueAt:asc' })
  const due: string | undefined = late.items[0].dueAt
  await sl.cases.entries(made.id, { kind: 'note', limit: 20 })
  const met: number | null = (await sl.cases.summary()).targets.resolve.metShare
  await sl.cases.erase(made.id, { keep: { admin: { outcome: 'repaired' } }, ifRev: made.rev })
  await sl.interactions.record({ interactionId: 'i1', scope: 'lot-4' })
  return { seen, words, channel, due, met }
}
