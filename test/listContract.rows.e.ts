// Rows for test/listContract.test.ts (see listContract.table.ts for what a row is).
//
// The newer lists: the routes that answer `{ items, nextCursor }` themselves (marked `standard` in the API's
// list table). They were never in SDK 2, so the upgrade table has no `list` entry for them, but the API holds
// them to the same rules: an option the route does not read is refused.
import * as SL from '../src/api'
import type { Row } from './listContract.table'

const C = 'c1'

export const ROWS_E: Row[] = [
  // ── asset.ts ─────────────────────────────────────────────────────────────────
  { name: 'assets.management.admin.history', call: (o) => SL.assets.management.admin.history('a1', { collectionId: C, ...o }) },

  // ── badges.ts, devices.ts ────────────────────────────────────────────────────
  { name: 'badges.admin.list', call: (o) => SL.badges.admin.list({ collectionId: C, userId: 'u1', includeEnded: true, ...o }) },
  { name: 'devices.admin.list', call: (o) => SL.devices.admin.list({ collectionId: C, includeUnpaired: true, ...o }) },

  // ── companies.ts, contact.ts ─────────────────────────────────────────────────
  { name: 'companies.admin.list', call: (o) => SL.companies.admin.list({ collectionId: C, tag: 'trade', assignedTo: 'u1', domain: 'acme.com', ...o }), opts: { q: 'acme' } },
  { name: 'companies.contacts.admin.list', call: (o) => SL.companies.contacts.admin.list({ collectionId: C, companyId: 'co1', includeEnded: true, ...o }) },
  { name: 'companies.suggestions.admin.list', call: (o) => SL.companies.suggestions.admin.list({ collectionId: C, minPeople: 3, ...o }) },
  { name: 'contacts.admin.listCompanies', whole: true, call: () => SL.contacts.admin.listCompanies({ collectionId: C, contactId: 'k1', includeEnded: true }) },

  // ── proof.ts ─────────────────────────────────────────────────────────────────
  { name: 'proofs.listWaiting', call: (o) => SL.proofs.listWaiting({ collectionId: C, ...o }) },
  { name: 'proofs.listSent', call: (o) => SL.proofs.listSent({ collectionId: C, ...o }) },

  // ── shortLinks.ts ────────────────────────────────────────────────────────────
  { name: 'shortLinks.admin.list', call: (o) => SL.shortLinks.admin.list({ collectionId: C, host: 'prv.bz', campaign: 'spring', status: 'active', ...o }), opts: { q: 'bottle', orderBy: [{ opens: 'desc' }] } },
  { name: 'shortLinks.admin.domains', whole: true, call: () => SL.shortLinks.admin.domains({ collectionId: C }) },

  // ── signInHistory.ts ─────────────────────────────────────────────────────────
  { name: 'signInHistory.mine', call: (o) => SL.signInHistory.mine({ clientId: 'ak1', outcome: 'success', ...o }) },
  { name: 'signInHistory.admin.listForContact', call: (o) => SL.signInHistory.admin.listForContact({ collectionId: C, contactId: 'k1', outcome: 'success', ...o }) },
  { name: 'signInHistory.admin.listStaff', call: (o) => SL.signInHistory.admin.listStaff({ collectionId: C, userId: 'u1', outcome: 'success', ...o }) },
]
