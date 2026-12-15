// Rows for test/listContract.test.ts (see listContract.table.ts for what a row is).
import * as SL from '../src/api'
import type { Row } from './listContract.table'

const C = 'c1'
const DAY = '2026-11-01T00:00:00Z'
const END = '2026-11-30T00:00:00Z'

export const ROWS_B: Row[] = [
  // ── analytics.ts ───────────────────────────────────────────────────────────────────────────────
  { name: 'analytics.admin.events', call: (o) => SL.analytics.admin.events({ collectionId: C, source: 'events', ...o }), opts: { orderBy: [{ timestamp: 'asc' }], from: DAY, to: END } },

  // ── appConfiguration.ts (userAppData) ──────────────────────────────────────────────────────────
  { name: 'userAppData.list', call: (o) => SL.userAppData.list({ ...o, appId: 'app1' }) },

  // ── authKit.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'authKit.list', call: (o) => SL.authKit.list({ ...o, collectionId: C }) },
  { name: 'authKit.listTrustedDevices', call: (o) => SL.authKit.listTrustedDevices({ ...o, clientId: 'client1' }) },

  // ── broadcasts.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'broadcasts.list', call: (o) => SL.broadcasts.list({ collectionId: C, appId: 'app1', ...o }) },
  { name: 'broadcasts.recipients', call: (o) => SL.broadcasts.recipients({ ...o, collectionId: C, id: 'b1' }) },

  // ── collection.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'collections.listUsers', call: (o) => SL.collections.listUsers({ ...o, collectionId: C }) },
  { name: 'collections.list', call: (o) => SL.collections.list(o) },

  // ── comms.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'comms.listMethods', whole: true, call: () => SL.comms.listMethods({ collectionId: C, type: 'email' }) },
  { name: 'comms.listByUser', call: (o) => SL.comms.listByUser({ collectionId: C, contactId: 'ct1', ...o }), opts: { from: DAY, to: END } },
  { name: 'comms.listRecipientIds', call: (o) => SL.comms.listRecipientIds({ collectionId: C, broadcastId: 'b1', ...o }), opts: { from: DAY, to: END } },

  // ── conditions.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'conditions.list', call: (o) => SL.conditions.list({ ...o, collectionId: C }) },
  { name: 'conditions.admin.list', call: (o) => SL.conditions.admin.list({ ...o, collectionId: C }) },

  // ── contact.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'contacts.listDuplicates', call: (o) => SL.contacts.listDuplicates({ ...o, collectionId: C }) },
  { name: 'contacts.list', call: (o) => SL.contacts.list({ collectionId: C, includeDeleted: true, ...o }) },
  { name: 'contacts.search', call: (o) => SL.contacts.search({ collectionId: C, tags: 'vip, trade', ...o }), opts: { q: 'jo', createdAt: { gte: DAY, lte: END } } },

  // ── interactions.ts ────────────────────────────────────────────────────────────────────────────
  { name: 'interactions.list', call: (o) => SL.interactions.list({ collectionId: C, appId: 'app1', ...o }) },
  { name: 'interactions.publicList', call: (o) => SL.interactions.publicList({ collectionId: C, appId: 'app1', ...o }) },
  { name: 'interactions.publicMyInteractions', call: (o) => SL.interactions.publicMyInteractions({ collectionId: C, body: { appId: 'app1', ...o } }), opts: { from: DAY, to: END } },
  { name: 'interactions.listEvents', call: (o) => SL.interactions.listEvents({ collectionId: C, appId: 'app1', ...o }), opts: { orderBy: [{ timestamp: 'desc' }], from: DAY, to: END, expand: ['interaction'] } },

  // ── journeys.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'journeys.list', call: (o) => SL.journeys.list({ collectionId: C, active: true, ...o }) },

  // ── journeysAnalytics.ts ───────────────────────────────────────────────────────────────────────
  { name: 'journeysAnalytics.recipients', call: (o) => SL.journeysAnalytics.recipients({ collectionId: C, journeyId: 'j1', stepId: 's1', status: 'entered', ...o }), opts: { from: DAY, to: END } },

  // ── loyalty.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'loyalty.listMemberHistory', call: (o) => SL.loyalty.listMemberHistory({ ...o, collectionId: C, schemeId: 'sch1', contactId: 'ct1' }) },
  { name: 'loyalty.list', call: (o) => SL.loyalty.list({ collectionId: C, includeDeleted: true, ...o }) },
  { name: 'loyalty.listEarningRules', call: (o) => SL.loyalty.listEarningRules({ ...o, collectionId: C, schemeId: 'sch1' }) },
  { name: 'loyalty.listMembers', call: (o) => SL.loyalty.listMembers({ ...o, collectionId: C, schemeId: 'sch1' }) },
  { name: 'loyalty.publicListMine', call: (o) => SL.loyalty.publicListMine({ ...o, collectionId: C }) },
  { name: 'loyalty.publicListMineHistory', call: (o) => SL.loyalty.publicListMineHistory({ ...o, collectionId: C, schemeId: 'sch1' }) },
  { name: 'loyalty.publicList', call: (o) => SL.loyalty.publicList({ ...o, collectionId: C }) },
  { name: 'loyalty.publicListEarningRules', call: (o) => SL.loyalty.publicListEarningRules({ ...o, collectionId: C, schemeId: 'sch1' }) },

  // ── order.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'orders.listItems', call: (o) => SL.orders.listItems({ ...o, collectionId: C, orderId: 'o1' }) },
  { name: 'orders.listLocationHistory', call: (o) => SL.orders.listLocationHistory({ ...o, collectionId: C, orderId: 'o1' }) },
  { name: 'orders.listTimeline', call: (o) => SL.orders.listTimeline({ collectionId: C, orderId: 'o1', isAdmin: true, ...o }), opts: { from: DAY, to: END } },
  { name: 'orders.list', call: (o) => SL.orders.list({ collectionId: C, status: 'pending', direction: 'purchase', ...o }), opts: { expand: ['items'] } },
  {
    name: 'orders.search',
    call: (o) => SL.orders.search({ collectionId: C, query: { status: 'pending' }, ...o }),
    opts: { orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], createdAt: { gte: DAY, lte: END }, updatedAt: { gte: DAY, lte: END }, expand: ['items'] },
  },

  // ── segments.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'segments.list', call: (o) => SL.segments.list({ collectionId: C, filterType: 'dynamic', ...o }) },
  { name: 'segments.recipients', call: (o) => SL.segments.recipients({ ...o, collectionId: C, id: 'seg1' }) },

  // ── shop.ts ────────────────────────────────────────────────────────────────────────────────────
  { name: 'shop.admin.listOrders', call: (o) => SL.shop.admin.listOrders({ collectionId: C, status: 'paid', ...o }) },
  { name: 'shop.admin.listPrices', call: (o) => SL.shop.admin.listPrices({ collectionId: C, productId: 'p1', active: true, ...o }) },
  { name: 'shop.myOrders', call: (o) => SL.shop.myOrders({ ...o, collectionId: C }) },
  { name: 'shop.admin.listDiscounts', call: (o) => SL.shop.admin.listDiscounts({ collectionId: C, active: true, ...o }), opts: { q: 'SUMMER' } },
  { name: 'shop.admin.listStockLevels', call: (o) => SL.shop.admin.listStockLevels({ collectionId: C, ...o }) },
  { name: 'shop.products', call: (o) => SL.shop.products({ collectionId: C, productIds: ['p1', 'p2'], category: 'gifts', ...o }), opts: { q: 'lavender', orderBy: [{ amount: 'asc' }] } },

  // ── memberships.ts ───────────────────────────────────────────────────────────────────────────
  { name: 'memberships.admin.list', call: (o) => SL.memberships.admin.list({ collectionId: C, live: true, ...o }) },
  { name: 'memberships.admin.listPlans', call: (o) => SL.memberships.admin.listPlans({ collectionId: C, active: true, ...o }) },
  { name: 'memberships.mine', call: (o) => SL.memberships.mine({ ...o, collectionId: C }) },
  { name: 'memberships.plans', call: (o) => SL.memberships.plans({ ...o, collectionId: C }) },

  // ── translations.ts ────────────────────────────────────────────────────────────────────────────
  { name: 'translations.list', call: (o) => SL.translations.list({ collectionId: C, targetLanguage: 'de', ...o }), opts: { q: 'welcome' } },
  { name: 'translations.lookup', whole: true, call: () => SL.translations.lookup({ collectionId: C, targetLanguage: 'de', texts: ['Hello'] }) },
  { name: 'translations.places', call: (o) => SL.translations.places({ ...o, collectionId: C, targetLanguage: 'de' }) },

  // ── userGroups.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'userGroups.history', call: (o) => SL.userGroups.history({ collectionId: C, userId: 'u1', ...o }), opts: { from: DAY, to: END } },
  { name: 'userGroups.history (one group)', call: (o) => SL.userGroups.history({ collectionId: C, userGroupId: 'g1', ...o }), opts: { from: DAY, to: END } },
  { name: 'userGroups.list', call: (o) => SL.userGroups.list({ ...o, collectionId: C }) },
  { name: 'userGroups.members', call: (o) => SL.userGroups.members({ ...o, collectionId: C, userGroupId: 'g1' }) },
  { name: 'userGroups.ofUser', call: (o) => SL.userGroups.ofUser({ ...o, collectionId: C, userId: 'u1' }) },

  // ── wallet.ts ──────────────────────────────────────────────────────────────────────────────────
  { name: 'walletPasses.list', call: (o) => SL.walletPasses.list({ collectionId: C, refType: 'event', refId: 'e1', includeVoided: true, ...o }) },
  { name: 'walletPasses.mine', call: (o) => SL.walletPasses.mine({ ...o, collectionId: C }) },
]
