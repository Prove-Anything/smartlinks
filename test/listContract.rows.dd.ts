// Rows for test/listContract.test.ts (see listContract.table.ts for what a row is).
import * as SL from '../src/api'
import type { Row } from './listContract.table'

const C = 'c1'
const DAY = '2026-11-01T00:00:00Z'
const END = '2026-11-30T00:00:00Z'

const RANGES = { createdAt: { gte: DAY, lte: END }, updatedAt: { gte: DAY, lte: END } }

export const ROWS_D: Row[] = [
  // ── claimSet.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'claimSets.admin.list', call: (o) => SL.claimSets.admin.list({ ...o, collectionId: C }) },
  { name: 'claimSets.admin.list (own)', call: (o) => SL.claimSets.admin.list({ ...o }) },
  { name: 'claimSets.admin.listTags', call: (o) => SL.claimSets.admin.listTags({ ...o, claimSetId: '12', collectionId: C }) },
  { name: 'claimSets.admin.listTags (own)', call: (o) => SL.claimSets.admin.listTags({ ...o, claimSetId: '12' }) },
  { name: 'claimSets.admin.listAssignedTags', call: (o) => SL.claimSets.admin.listAssignedTags({ ...o, claimSetId: '12', collectionId: C }) },
  { name: 'claimSets.admin.listAssignedTags (own)', call: (o) => SL.claimSets.admin.listAssignedTags({ ...o, claimSetId: '12' }) },
  { name: 'claimSets.ranges.admin.list', call: (o) => SL.claimSets.ranges.admin.list({ ...o, claimSetId: '12', collectionId: C }) },
  { name: 'claimSets.ranges.admin.list (partner)', call: (o) => SL.claimSets.ranges.admin.list({ ...o, claimSetId: '12', partnerId: 'p1' }) },
  { name: 'claimSets.ranges.admin.tags', call: (o) => SL.claimSets.ranges.admin.tags({ claimSetId: '12', rangeId: 'r1', keys: true, ...o, collectionId: C }) },
  { name: 'claimSets.ranges.admin.tags (partner)', call: (o) => SL.claimSets.ranges.admin.tags({ claimSetId: '12', rangeId: 'r1', keys: true, ...o, partnerId: 'p1' }) },

  // ── containers.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'containers.admin.listForItem', call: (o) => SL.containers.admin.listForItem({ collectionId: C, itemType: 'proof', itemId: 'unit-1', productId: 'p1', ...o }) },
  { name: 'containers.admin.list', call: (o) => SL.containers.admin.list({ collectionId: C, containerType: 'pallet', status: 'active', ref: 'P-1', parentContainerId: 'k1', topLevel: false, ...o }) },
  { name: 'containers.admin.listItems', call: (o) => SL.containers.admin.listItems({ collectionId: C, containerId: 'k1', history: true, ...o }) },
  { name: 'containers.list', call: (o) => SL.containers.list({ collectionId: C, containerType: 'cask', parentContainerId: 'k1', topLevel: true, ...o }) },
  { name: 'containers.listItems', call: (o) => SL.containers.listItems({ ...o, collectionId: C, containerId: 'k1' }) },

  // ── crate.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'crates.admin.list', call: (o) => SL.crates.admin.list({ collectionId: C, includeDeleted: true, ...o }) },

  // ── facets.ts ──────────────────────────────────────────────────────────────────────────────────
  { name: 'facets.admin.list', whole: true, call: () => SL.facets.admin.list({ collectionId: C, includeDeleted: true, kind: 'custom', reserved: false, namespace: 'catalog' }) },
  { name: 'facets.admin.listValues', call: (o) => SL.facets.admin.listValues({ collectionId: C, facetKey: 'brand', includeDeleted: true, ...o }) },
  { name: 'facets.admin.namespaces', whole: true, call: () => SL.facets.admin.namespaces({ collectionId: C }) },
  { name: 'facets.list', whole: true, call: () => SL.facets.list({ collectionId: C, namespace: 'catalog' }) },
  { name: 'facets.listValues', call: (o) => SL.facets.listValues({ ...o, collectionId: C, facetKey: 'brand' }) },
  { name: 'facets.namespaces', whole: true, call: () => SL.facets.namespaces({ collectionId: C }) },
  { name: 'facets.counts', whole: true, call: () => SL.facets.counts({ collectionId: C, facetKeys: ['brand'], q: 'jo', ...RANGES, filter: { status: ['active'] } }) },
  { name: 'facets.admin.counts', whole: true, call: () => SL.facets.admin.counts({ collectionId: C, facetKeys: ['brand'], q: 'jo', ...RANGES, filter: { status: ['active'] } }) },

  // ── lots.ts ────────────────────────────────────────────────────────────────────────────────────
  { name: 'lots.admin.list', call: (o) => SL.lots.admin.list({ collectionId: C, status: 'open', productId: 'p1', includeDeleted: true, ...o }), opts: { q: 'jo' } },
  { name: 'lots.admin.listProducts', call: (o) => SL.lots.admin.listProducts({ ...o, collectionId: C, lotId: 'l1' }) },
  { name: 'lots.list', call: (o) => SL.lots.list({ collectionId: C, status: 'open', productId: 'p1', ...o }), opts: { q: 'jo' } },
  { name: 'lots.listProducts', call: (o) => SL.lots.listProducts({ ...o, collectionId: C, lotId: 'l1' }) },

  // ── nfc.ts ─────────────────────────────────────────────────────────────────────────────────────
  { name: 'nfc.resolveTag', whole: true, call: () => SL.nfc.resolveTag({ tagId: '04A1B2C3D4E5F6' }) },

  // ── products.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'products.admin.list', call: (o) => SL.products.admin.list({ ...o, collectionId: C }), opts: { expand: ['facets'] } },
  { name: 'products.list', call: (o) => SL.products.list({ ...o, collectionId: C }), opts: { expand: ['facets'] } },
  { name: 'products.admin.listAssets', call: (o) => SL.products.admin.listAssets({ ...o, collectionId: C, productId: 'p1' }) },
  { name: 'products.listAssets', call: (o) => SL.products.listAssets({ ...o, collectionId: C, productId: 'p1' }) },
  {
    name: 'products.admin.search',
    call: (o) => SL.products.admin.search({ collectionId: C, filter: { status: ['active'], sku: 'S1' }, ...o }),
    opts: { q: 'jo', orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }], ...RANGES, expand: ['facets'] },
  },
  {
    name: 'products.search',
    call: (o) => SL.products.search({ collectionId: C, filter: { status: ['active'], sku: 'S1' }, ...o }),
    opts: { q: 'jo', orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }], ...RANGES, expand: ['facets'] },
  },

  // ── proof.ts ───────────────────────────────────────────────────────────────────────────────────
  {
    name: 'proofs.admin.listForProduct',
    call: (o) => SL.proofs.admin.listForProduct({ collectionId: C, productId: 'p1', filterBy: [{ field: 'values.colour', value: 'red' }], ...o }),
    opts: { expand: ['assets'] },
  },
  { name: 'proofs.admin.listByBatch', call: (o) => SL.proofs.admin.listByBatch({ ...o, collectionId: C, productId: 'p1', batchId: 'b1' }) },
  { name: 'proofs.admin.listByProduct', call: (o) => SL.proofs.admin.listByProduct({ ...o, collectionId: C, productId: 'p1' }) },
  { name: 'proofs.admin.listByUser', call: (o) => SL.proofs.admin.listByUser({ ...o, collectionId: C, userId: 'u1' }) },
  { name: 'proofs.list', call: (o) => SL.proofs.list({ ...o, collectionId: C }), opts: { expand: ['product'] } },
  { name: 'proofs.listGrants', call: (o) => SL.proofs.listGrants({ ...o, collectionId: C, productId: 'p1', proofId: 'pr1' }) },

  // ── tags.ts ────────────────────────────────────────────────────────────────────────────────────
  { name: 'tags.admin.byRef', call: (o) => SL.tags.admin.byRef({ collectionId: C, refType: 'container', refId: 'k1', ...o }) },
  { name: 'tags.admin.list', call: (o) => SL.tags.admin.list({ collectionId: C, productId: 'p1', variantId: 'v1', batchId: 'b1', refType: 'container', refId: 'k1', ...o }) },
  { name: 'tags.resolve', whole: true, call: () => SL.tags.resolve({ collectionId: C, tagIds: ['NFC-001', 'NFC-002'], expand: ['product'] }) },
  { name: 'tags.byRef', call: (o) => SL.tags.byRef({ collectionId: C, refType: 'container', refId: 'k1', ...o }), opts: { expand: ['container'] } },
  { name: 'tags.byRefPost', call: (o) => SL.tags.byRefPost({ collectionId: C, refType: 'container', refId: 'k1', ...o }), opts: { expand: ['container'] } },
]
