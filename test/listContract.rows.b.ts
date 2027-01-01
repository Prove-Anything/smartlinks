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
  { name: 'authKit.admin.list', call: (o) => SL.authKit.admin.list({ ...o, collectionId: C }) },
  { name: 'authKit.listTrustedDevices', call: (o) => SL.authKit.listTrustedDevices({ ...o, clientId: 'client1' }) },

  // ── broadcasts.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'broadcasts.admin.list', call: (o) => SL.broadcasts.admin.list({ collectionId: C, appId: 'app1', ...o }) },
  { name: 'broadcasts.admin.recipients', call: (o) => SL.broadcasts.admin.recipients({ ...o, collectionId: C, id: 'b1' }) },

  // ── collection.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'collections.admin.listUsers', call: (o) => SL.collections.admin.listUsers({ ...o, collectionId: C }) },
  { name: 'collections.admin.list', call: (o) => SL.collections.admin.list(o) },

  // ── comms.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'comms.listMethods', whole: true, call: () => SL.comms.listMethods({ collectionId: C, type: 'email' }) },
  { name: 'comms.admin.listByUser', call: (o) => SL.comms.admin.listByUser({ collectionId: C, contactId: 'ct1', ...o }), opts: { from: DAY, to: END } },
  { name: 'comms.admin.listRecipientIds', call: (o) => SL.comms.admin.listRecipientIds({ collectionId: C, broadcastId: 'b1', ...o }), opts: { from: DAY, to: END } },

  // ── conditions.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'conditions.list', call: (o) => SL.conditions.list({ ...o, collectionId: C }) },
  { name: 'conditions.admin.list', call: (o) => SL.conditions.admin.list({ ...o, collectionId: C }) },

  // ── contact.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'contacts.admin.listDuplicates', call: (o) => SL.contacts.admin.listDuplicates({ ...o, collectionId: C }) },
  { name: 'contacts.admin.list', call: (o) => SL.contacts.admin.list({ collectionId: C, includeDeleted: true, ...o }) },
  { name: 'contacts.admin.search', call: (o) => SL.contacts.admin.search({ collectionId: C, tags: 'vip, trade', ...o }), opts: { q: 'jo', createdAt: { gte: DAY, lte: END } } },

  // ── interactions.ts ────────────────────────────────────────────────────────────────────────────
  { name: 'interactions.admin.list', call: (o) => SL.interactions.admin.list({ collectionId: C, appId: 'app1', ...o }) },
  { name: 'interactions.list', call: (o) => SL.interactions.list({ collectionId: C, appId: 'app1', ...o }) },
  { name: 'interactions.myInteractions', call: (o) => SL.interactions.myInteractions({ collectionId: C, body: { appId: 'app1', ...o } }), opts: { from: DAY, to: END } },
  { name: 'interactions.admin.listEvents', call: (o) => SL.interactions.admin.listEvents({ collectionId: C, appId: 'app1', ...o }), opts: { orderBy: [{ timestamp: 'desc' }], from: DAY, to: END, expand: ['interaction'] } },

  // ── journeys.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'journeys.admin.list', call: (o) => SL.journeys.admin.list({ collectionId: C, active: true, ...o }) },

  // ── journeysAnalytics.ts ───────────────────────────────────────────────────────────────────────
  { name: 'journeysAnalytics.admin.recipients', call: (o) => SL.journeysAnalytics.admin.recipients({ collectionId: C, journeyId: 'j1', stepId: 's1', status: 'entered', ...o }), opts: { from: DAY, to: END } },

  // ── loyalty.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'loyalty.admin.listMemberHistory', call: (o) => SL.loyalty.admin.listMemberHistory({ ...o, collectionId: C, schemeId: 'sch1', contactId: 'ct1' }) },
  { name: 'loyalty.admin.list', call: (o) => SL.loyalty.admin.list({ collectionId: C, includeDeleted: true, ...o }) },
  { name: 'loyalty.admin.listEarningRules', call: (o) => SL.loyalty.admin.listEarningRules({ ...o, collectionId: C, schemeId: 'sch1' }) },
  { name: 'loyalty.admin.listMembers', call: (o) => SL.loyalty.admin.listMembers({ ...o, collectionId: C, schemeId: 'sch1' }) },
  { name: 'loyalty.listMine', call: (o) => SL.loyalty.listMine({ ...o, collectionId: C }) },
  { name: 'loyalty.listMineHistory', call: (o) => SL.loyalty.listMineHistory({ ...o, collectionId: C, schemeId: 'sch1' }) },
  { name: 'loyalty.list', call: (o) => SL.loyalty.list({ ...o, collectionId: C }) },
  { name: 'loyalty.listEarningRules', call: (o) => SL.loyalty.listEarningRules({ ...o, collectionId: C, schemeId: 'sch1' }) },

  // ── order.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'orders.admin.listItems', call: (o) => SL.orders.admin.listItems({ ...o, collectionId: C, orderId: 'o1' }) },
  { name: 'orders.admin.listLocationHistory', call: (o) => SL.orders.admin.listLocationHistory({ ...o, collectionId: C, orderId: 'o1' }) },
  { name: 'orders.admin.listTimeline', call: (o) => SL.orders.admin.listTimeline({ collectionId: C, orderId: 'o1', isAdmin: true, ...o }), opts: { from: DAY, to: END } },
  { name: 'orders.admin.list', call: (o) => SL.orders.admin.list({ collectionId: C, status: 'pending', direction: 'purchase', ...o }), opts: { expand: ['items'] } },
  {
    name: 'orders.admin.search',
    call: (o) => SL.orders.admin.search({ collectionId: C, filter: { status: 'pending' }, ...o }),
    opts: { orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], createdAt: { gte: DAY, lte: END }, updatedAt: { gte: DAY, lte: END }, expand: ['items'] },
  },

  // ── segments.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'segments.admin.list', call: (o) => SL.segments.admin.list({ collectionId: C, filterType: 'dynamic', ...o }) },
  { name: 'segments.admin.recipients', call: (o) => SL.segments.admin.recipients({ ...o, collectionId: C, id: 'seg1' }) },

  // ── shop.ts ────────────────────────────────────────────────────────────────────────────────────
  { name: 'shop.admin.listOrders', call: (o) => SL.shop.admin.listOrders({ collectionId: C, status: 'paid', ...o }) },
  { name: 'shop.admin.listPrices', call: (o) => SL.shop.admin.listPrices({ collectionId: C, productId: 'p1', active: true, ...o }) },
  { name: 'shop.myOrders', call: (o) => SL.shop.myOrders({ ...o, collectionId: C }) },
  { name: 'shop.admin.listDiscounts', call: (o) => SL.shop.admin.listDiscounts({ collectionId: C, active: true, ...o }), opts: { q: 'SUMMER' } },
  { name: 'shop.admin.listStockLevels', call: (o) => SL.shop.admin.listStockLevels({ collectionId: C, ...o }) },
  { name: 'shop.products', call: (o) => SL.shop.products({ collectionId: C, productIds: ['p1', 'p2'], category: 'gifts', ...o }), opts: { q: 'lavender', orderBy: [{ amount: 'asc' }] } },

  // ── memberships.ts ───────────────────────────────────────────────────────────────────────────
  { name: 'memberships.admin.list', call: (o) => SL.memberships.admin.list({ collectionId: C, live: true, ...o }), opts: { endsAt: { gte: DAY, lte: END } } },
  { name: 'memberships.admin.listPlans', call: (o) => SL.memberships.admin.listPlans({ collectionId: C, active: true, ...o }) },
  { name: 'memberships.mine', call: (o) => SL.memberships.mine({ ...o, collectionId: C }) },
  { name: 'memberships.plans', call: (o) => SL.memberships.plans({ ...o, collectionId: C }) },

  // ── translations.ts ────────────────────────────────────────────────────────────────────────────
  { name: 'translations.admin.list', call: (o) => SL.translations.admin.list({ collectionId: C, targetLanguage: 'de', ...o }), opts: { q: 'welcome' } },
  { name: 'translations.lookup', whole: true, call: () => SL.translations.lookup({ collectionId: C, targetLanguage: 'de', texts: ['Hello'] }) },
  { name: 'translations.admin.places', call: (o) => SL.translations.admin.places({ ...o, collectionId: C, targetLanguage: 'de' }) },

  // ── userGroups.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'userGroups.admin.history', call: (o) => SL.userGroups.admin.history({ collectionId: C, userId: 'u1', ...o }), opts: { from: DAY, to: END } },
  { name: 'userGroups.admin.history (one group)', call: (o) => SL.userGroups.admin.history({ collectionId: C, userGroupId: 'g1', ...o }), opts: { from: DAY, to: END } },
  { name: 'userGroups.admin.list', call: (o) => SL.userGroups.admin.list({ ...o, collectionId: C }) },
  { name: 'userGroups.admin.members', call: (o) => SL.userGroups.admin.members({ ...o, collectionId: C, userGroupId: 'g1' }) },
  { name: 'userGroups.admin.ofUser', call: (o) => SL.userGroups.admin.ofUser({ ...o, collectionId: C, userId: 'u1' }) },

  // ── wallet.ts ──────────────────────────────────────────────────────────────────────────────────
  { name: 'walletPasses.admin.list', call: (o) => SL.walletPasses.admin.list({ collectionId: C, refType: 'event', refId: 'e1', includeVoided: true, ...o }) },
  { name: 'walletPasses.mine', call: (o) => SL.walletPasses.mine({ ...o, collectionId: C }) },
]
