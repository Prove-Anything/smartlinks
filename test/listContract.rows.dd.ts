// Rows for test/listContract.test.ts (see listContract.table.ts for what a row is).
import * as SL from '../src/api'
import type { Row } from './listContract.table'

const C = 'c1'
const DAY = '2026-11-01T00:00:00Z'
const END = '2026-11-30T00:00:00Z'

const RANGES = { createdAt: { gte: DAY, lte: END }, updatedAt: { gte: DAY, lte: END } }

export const ROWS_D: Row[] = [
  // ── claimSet.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'claimSets.list', call: (o) => SL.claimSets.list({ ...o, collectionId: C }) },
  { name: 'claimSets.list (own)', call: (o) => SL.claimSets.list({ ...o }) },
  { name: 'claimSets.listTags', call: (o) => SL.claimSets.listTags({ ...o, claimSetId: '12', collectionId: C }) },
  { name: 'claimSets.listTags (own)', call: (o) => SL.claimSets.listTags({ ...o, claimSetId: '12' }) },
  { name: 'claimSets.listAssignedTags', call: (o) => SL.claimSets.listAssignedTags({ ...o, claimSetId: '12', collectionId: C }) },
  { name: 'claimSets.listAssignedTags (own)', call: (o) => SL.claimSets.listAssignedTags({ ...o, claimSetId: '12' }) },
  { name: 'claimSets.ranges.list', call: (o) => SL.claimSets.ranges.list({ collectionId: C }, '12', o) },
  { name: 'claimSets.ranges.list (partner)', call: (o) => SL.claimSets.ranges.list({ partnerId: 'p1' }, '12', o) },
  { name: 'claimSets.ranges.tags', call: (o) => SL.claimSets.ranges.tags({ collectionId: C }, '12', 'r1', { keys: true, ...o }) },
  { name: 'claimSets.ranges.tags (partner)', call: (o) => SL.claimSets.ranges.tags({ partnerId: 'p1' }, '12', 'r1', { keys: true, ...o }) },

  // ── containers.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'containers.listForItem', call: (o) => SL.containers.listForItem({ collectionId: C, itemType: 'proof', itemId: 'unit-1', productId: 'p1', ...o }) },
  { name: 'containers.list', call: (o) => SL.containers.list({ collectionId: C, containerType: 'pallet', status: 'active', ref: 'P-1', parentContainerId: 'k1', topLevel: false, ...o }) },
  { name: 'containers.listItems', call: (o) => SL.containers.listItems({ collectionId: C, containerId: 'k1', history: true, ...o }) },
  { name: 'containers.publicList', call: (o) => SL.containers.publicList({ collectionId: C, containerType: 'cask', parentContainerId: 'k1', topLevel: true, ...o }) },
  { name: 'containers.publicListItems', call: (o) => SL.containers.publicListItems({ ...o, collectionId: C, containerId: 'k1' }) },

  // ── crate.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'crates.list', call: (o) => SL.crates.list({ collectionId: C, includeDeleted: true, ...o }) },

  // ── facets.ts ──────────────────────────────────────────────────────────────────────────────────
  { name: 'facets.list', whole: true, call: () => SL.facets.list({ collectionId: C, includeDeleted: true, kind: 'custom', reserved: false, namespace: 'catalog' }) },
  { name: 'facets.listValues', call: (o) => SL.facets.listValues({ collectionId: C, facetKey: 'brand', includeDeleted: true, ...o }) },
  { name: 'facets.namespaces', whole: true, call: () => SL.facets.namespaces({ collectionId: C }) },
  { name: 'facets.publicList', whole: true, call: () => SL.facets.publicList({ collectionId: C, namespace: 'catalog' }) },
  { name: 'facets.publicListValues', call: (o) => SL.facets.publicListValues({ ...o, collectionId: C, facetKey: 'brand' }) },
  { name: 'facets.publicNamespaces', whole: true, call: () => SL.facets.publicNamespaces({ collectionId: C }) },
  { name: 'facets.publicQuery', whole: true, call: () => SL.facets.publicQuery({ collectionId: C, facetKeys: ['brand'], q: 'jo', ...RANGES, query: { status: ['active'] } }) },
  { name: 'facets.query', whole: true, call: () => SL.facets.query({ collectionId: C, facetKeys: ['brand'], q: 'jo', ...RANGES, query: { status: ['active'] } }) },

  // ── lots.ts ────────────────────────────────────────────────────────────────────────────────────
  { name: 'lots.list', call: (o) => SL.lots.list({ collectionId: C, status: 'open', productId: 'p1', includeDeleted: true, ...o }), opts: { q: 'jo' } },
  { name: 'lots.listProducts', call: (o) => SL.lots.listProducts({ ...o, collectionId: C, lotId: 'l1' }) },
  { name: 'lots.publicList', call: (o) => SL.lots.publicList({ collectionId: C, status: 'open', productId: 'p1', ...o }), opts: { q: 'jo' } },
  { name: 'lots.publicListProducts', call: (o) => SL.lots.publicListProducts({ ...o, collectionId: C, lotId: 'l1' }) },

  // ── nfc.ts ─────────────────────────────────────────────────────────────────────────────────────
  { name: 'nfc.resolveTag', whole: true, call: () => SL.nfc.resolveTag({ tagId: '04A1B2C3D4E5F6' }) },

  // ── products.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'products.admin.list', call: (o) => SL.products.admin.list({ ...o, collectionId: C }), opts: { expand: ['facets'] } },
  { name: 'products.list', call: (o) => SL.products.list({ ...o, collectionId: C }), opts: { expand: ['facets'] } },
  { name: 'products.admin.listAssets', call: (o) => SL.products.admin.listAssets({ ...o, collectionId: C, productId: 'p1' }) },
  { name: 'products.listAssets', call: (o) => SL.products.listAssets({ ...o, collectionId: C, productId: 'p1' }) },
  {
    name: 'products.admin.query',
    call: (o) => SL.products.admin.query({ collectionId: C, query: { status: ['active'], sku: 'S1' }, ...o }),
    opts: { q: 'jo', orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }], ...RANGES, expand: ['facets'] },
  },
  {
    name: 'products.query',
    call: (o) => SL.products.query({ collectionId: C, query: { status: ['active'], sku: 'S1' }, ...o }),
    opts: { q: 'jo', orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }], ...RANGES, expand: ['facets'] },
  },

  // ── proof.ts ───────────────────────────────────────────────────────────────────────────────────
  {
    name: 'proofs.listForProduct',
    call: (o) => SL.proofs.listForProduct({ collectionId: C, productId: 'p1', filterBy: [{ field: 'values.colour', value: 'red' }], ...o }),
    opts: { expand: ['assets'] },
  },
  { name: 'proofs.listByBatch', call: (o) => SL.proofs.listByBatch({ ...o, collectionId: C, productId: 'p1', batchId: 'b1' }) },
  { name: 'proofs.listByProduct', call: (o) => SL.proofs.listByProduct({ ...o, collectionId: C, productId: 'p1' }) },
  { name: 'proofs.listByUser', call: (o) => SL.proofs.listByUser({ ...o, collectionId: C, userId: 'u1' }) },
  { name: 'proofs.list', call: (o) => SL.proofs.list({ ...o, collectionId: C }), opts: { expand: ['product'] } },
  { name: 'proofs.listGrants', call: (o) => SL.proofs.listGrants({ ...o, collectionId: C, productId: 'p1', proofId: 'pr1' }) },

  // ── tags.ts ────────────────────────────────────────────────────────────────────────────────────
  { name: 'tags.byRef', call: (o) => SL.tags.byRef({ collectionId: C, refType: 'container', refId: 'k1', ...o }) },
  { name: 'tags.list', call: (o) => SL.tags.list({ collectionId: C, productId: 'p1', variantId: 'v1', batchId: 'b1', refType: 'container', refId: 'k1', ...o }) },
  { name: 'tags.resolve', whole: true, call: () => SL.tags.resolve({ collectionId: C, tagIds: ['NFC-001', 'NFC-002'], embed: 'product' }) },
  { name: 'tags.resolveQuery', whole: true, call: () => SL.tags.resolveQuery({ collectionId: C, tagIds: 'NFC-001,NFC-002', embed: 'product' }) },
  { name: 'tags.publicByRef', call: (o) => SL.tags.publicByRef({ collectionId: C, refType: 'container', refId: 'k1', embed: 'container', ...o }) },
  { name: 'tags.publicByRefPost', call: (o) => SL.tags.publicByRefPost({ collectionId: C, refType: 'container', refId: 'k1', embed: 'container', ...o }) },
]
