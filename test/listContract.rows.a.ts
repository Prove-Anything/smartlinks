// Rows for test/listContract.test.ts (see listContract.table.ts for what a row is).
import * as SL from '../src/api'
import type { Row } from './listContract.table'

const C = 'c1'
const DAY = '2026-11-01T00:00:00Z'
const END = '2026-11-30T00:00:00Z'

const A = 'a1'
const RANGE = { gte: DAY, lte: END }
const TARGET = { productId: 'p1' }

// What each cases / threads / records list takes beside limit and cursor.
const CASES = { customId: 'RMA-1', sourceSystem: 'erp', orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }], createdAt: RANGE, updatedAt: RANGE, closedAt: RANGE }
const STAFF_CASES = { ...CASES, dueAt: RANGE, overdue: true, dataFilter: { item: 'Kettle' }, ownerFilter: { name: 'Ann' }, adminFilter: { coverStatus: 'in:in,out' }, q: 'kt-5', qFields: 'ref,data.serial' }
const THREADS = { visibility: 'public', orderBy: [{ lastReplyAt: 'desc' }], createdAt: RANGE, updatedAt: RANGE }
const RECORDS = { scopeType: 'product', scopeId: 'p1', q: 'water', orderBy: [{ updatedAt: 'desc' }], createdAt: RANGE, updatedAt: RANGE, startsAt: RANGE, expiresAt: RANGE }
const BOOKINGS = { orderBy: [{ startsAt: 'desc' }], from: DAY, to: END }

export const ROWS_A: Row[] = [
  // ── appConfiguration.ts ────────────────────────────────────────────────────────────────────────
  // getData: one route per scope (collection, product, variant, batch, or no collection), public and admin.
  { name: 'appConfiguration.listData', call: (o) => SL.appConfiguration.listData({ appId: A, collectionId: C, ...o }) },
  { name: 'appConfiguration.listData (product)', call: (o) => SL.appConfiguration.listData({ appId: A, collectionId: C, productId: 'p1', ...o }) },
  { name: 'appConfiguration.listData (variant)', call: (o) => SL.appConfiguration.listData({ appId: A, collectionId: C, productId: 'p1', variantId: 'v1', ...o }) },
  { name: 'appConfiguration.listData (batch)', call: (o) => SL.appConfiguration.listData({ appId: A, collectionId: C, productId: 'p1', batchId: 'b1', ...o }) },
  { name: 'appConfiguration.listData (no collection)', call: (o) => SL.appConfiguration.listData({ appId: A, ...o }) },
  { name: 'appConfiguration.admin.listData', call: (o) => SL.appConfiguration.admin.listData({ appId: A, collectionId: C, ...o }) },
  { name: 'appConfiguration.admin.listData (product)', call: (o) => SL.appConfiguration.admin.listData({ appId: A, collectionId: C, productId: 'p1', ...o }) },
  { name: 'appConfiguration.admin.listData (variant)', call: (o) => SL.appConfiguration.admin.listData({ appId: A, collectionId: C, productId: 'p1', variantId: 'v1', ...o }) },
  { name: 'appConfiguration.admin.listData (batch)', call: (o) => SL.appConfiguration.admin.listData({ appId: A, collectionId: C, productId: 'p1', batchId: 'b1', ...o }) },
  { name: 'appConfiguration.listWidgets', whole: true, call: () => SL.appConfiguration.listWidgets({ collectionId: C, force: true }) },

  // ── appObjects.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'app.cases.list', call: (o) => SL.app.cases.list({ ...o, collectionId: C, appId: A }), opts: CASES },
  { name: 'app.cases.admin.list', call: (o) => SL.app.cases.admin.list({ ...o, collectionId: C, appId: A }), opts: STAFF_CASES },
  { name: 'app.cases.admin.listAll', call: (o) => SL.app.cases.admin.listAll({ ...o, collectionId: C }), opts: { ...STAFF_CASES, appId: A } },
  { name: 'app.cases.entries', call: (o) => SL.app.cases.entries('k1', { ...o, collectionId: C, appId: A }), opts: { kind: 'update' } },
  { name: 'app.cases.admin.entries', call: (o) => SL.app.cases.admin.entries('k1', { ...o, collectionId: C, appId: A }), opts: { kind: 'note' } },
  { name: 'app.options.list', call: (o) => SL.app.options.list({ ...o, collectionId: C, appId: A, source: 'type:machine' }), opts: { q: 'mix' } },
  { name: 'app.options.admin.list', call: (o) => SL.app.options.admin.list({ ...o, collectionId: C, appId: A, source: 'type:machine' }), opts: { q: 'mix' } },
  { name: 'app.records.list', call: (o) => SL.app.records.list({ ...o, collectionId: C, appId: A }), opts: RECORDS },
  { name: 'app.records.admin.list', call: (o) => SL.app.records.admin.list({ ...o, collectionId: C, appId: A }), opts: RECORDS },
  { name: 'app.records.match', call: (o) => SL.app.records.match({ collectionId: C, appId: A, target: TARGET, ...o }) },
  { name: 'app.records.admin.match', call: (o) => SL.app.records.admin.match({ collectionId: C, appId: A, target: TARGET, ...o }) },
  { name: 'app.records.resolveAll', call: (o) => SL.app.records.resolveAll({ collectionId: C, appId: A, context: TARGET, ...o }) },
  { name: 'app.records.admin.resolveAll', call: (o) => SL.app.records.admin.resolveAll({ collectionId: C, appId: A, context: TARGET, ...o }) },
  { name: 'app.threads.list', call: (o) => SL.app.threads.list({ ...o, collectionId: C, appId: A }), opts: THREADS },
  { name: 'app.threads.admin.list', call: (o) => SL.app.threads.admin.list({ ...o, collectionId: C, appId: A }), opts: THREADS },

  // ── asset.ts ───────────────────────────────────────────────────────────────────────────────────
  // asset.list: one route per scope.
  { name: 'assets.list', call: (o) => SL.assets.list({ collectionId: C, appId: A, ...o }) },
  { name: 'assets.list (product)', call: (o) => SL.assets.list({ collectionId: C, productId: 'p1', appId: A, ...o }) },
  { name: 'assets.list (proof)', call: (o) => SL.assets.list({ collectionId: C, productId: 'p1', proofId: 'pr1', appId: A, ...o }) },
  { name: 'assets.admin.list', call: (o) => SL.assets.admin.list({ collectionId: C, assetType: 'Image', include: ['temporary', 'derived'], ...o }), opts: { q: 'red shoe', orderBy: [{ name: 'asc' }] } },
  { name: 'assets.listForCollection', call: (o) => SL.assets.listForCollection({ ...o, collectionId: C }) },
  { name: 'assets.listForProduct', call: (o) => SL.assets.listForProduct({ ...o, collectionId: C, productId: 'p1' }) },
  { name: 'assets.listForProof', call: (o) => SL.assets.listForProof({ ...o, collectionId: C, productId: 'p1', proofId: 'pr1', appId: A }) },

  // ── attestation.ts ─────────────────────────────────────────────────────────────────────────────
  { name: 'attestation.list', call: (o) => SL.attestation.list(C, 'p1', 'pr1', o) },

  // ── attestations.ts ────────────────────────────────────────────────────────────────────────────
  { name: 'attestations.admin.list', call: (o) => SL.attestations.admin.list({ collectionId: C, subjectType: 'container', subjectId: 'k1', ...o }), opts: { recordedAt: RANGE } },
  { name: 'attestations.containerList', call: (o) => SL.attestations.containerList({ ...o, collectionId: C, containerId: 'k1' }), opts: { recordedAt: RANGE } },
  { name: 'attestations.list', call: (o) => SL.attestations.list({ collectionId: C, subjectType: 'proof', subjectId: 'pr1', ...o }), opts: { recordedAt: RANGE } },

  // ── batch.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'batches.admin.listTags', call: (o) => SL.batches.admin.listTags({ ...o, collectionId: C, batchId: 'b1', claimSetId: '000001' }) },
  { name: 'batches.admin.list', call: (o) => SL.batches.admin.list({ ...o, collectionId: C, productId: 'p1' }) },
  { name: 'batches.admin.searchInCollection', call: (o) => SL.batches.admin.searchInCollection({ collectionId: C, productId: 'p1', ...o }), opts: { q: 'B-2026' } },

  // ── bookings.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'bookings.blocks.admin.list', call: (o) => SL.bookings.blocks.admin.list({ collectionId: C, appId: A, resourceType: 'record', resourceId: 'staff-1', ...o }), opts: { from: DAY, to: END } },
  { name: 'bookings.admin.list', call: (o) => SL.bookings.admin.list({ ...o, collectionId: C, appId: A }), opts: BOOKINGS },
  { name: 'bookings.mine', call: (o) => SL.bookings.mine({ ...o, collectionId: C, appId: A }), opts: BOOKINGS },
  { name: 'bookings.slots.list', call: (o) => SL.bookings.slots.list({ collectionId: C, appId: A, available: true, ...o }), opts: BOOKINGS },
  { name: 'bookings.slots.admin.list', call: (o) => SL.bookings.slots.admin.list({ collectionId: C, appId: A, available: true, ...o }), opts: BOOKINGS },

  // ── config.ts ──────────────────────────────────────────────────────────────────────────────────
  { name: 'config.listFields', whole: true, call: () => SL.config.listFields() },
  { name: 'config.listProofTypes', whole: true, call: () => SL.config.listProofTypes() },

  // ── form.ts ────────────────────────────────────────────────────────────────────────────────────
  { name: 'forms.list', call: (o) => SL.forms.list({ ...o, collectionId: C }) },
  { name: 'forms.admin.list', call: (o) => SL.forms.admin.list({ ...o, collectionId: C }) },

  // ── template.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'templates.admin.list', call: (o) => SL.templates.admin.list({ ...o, collectionId: C }) },
  { name: 'templates.listAllowed', call: (o) => SL.templates.listAllowed({ ...o, collectionId: C }) },
  { name: 'templates.listAllowedGlobal', call: (o) => SL.templates.listAllowedGlobal({ ...o, collectionId: C }) },

  // ── variant.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'variants.admin.list', call: (o) => SL.variants.admin.list({ ...o, collectionId: C, productId: 'p1' }) },
]
