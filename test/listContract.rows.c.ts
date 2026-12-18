// Rows for test/listContract.test.ts (see listContract.table.ts for what a row is).
import * as SL from '../src/api'
import type { Row } from './listContract.table'
import { getAppContext, setAppContext } from '../src/http'

const C = 'c1'
const DAY = '2026-11-01T00:00:00Z'
const END = '2026-11-30T00:00:00Z'

export const ROWS_C: Row[] = [
  // ── adminCards.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'adminCards.admin.list', whole: true, call: () => SL.adminCards.admin.list({ collectionId: C }) },

  // ── ai.ts ──────────────────────────────────────────────────────────────────────────────────────
  { name: 'ai.agent.admin.listTools', whole: true, call: () => SL.ai.agent.admin.listTools({ collectionId: C, allowCapabilities: 'read', only: 'knowledge.admin.search' }) },
  { name: 'ai.skills.admin.list', whole: true, call: () => SL.ai.skills.admin.list({ collectionId: C }) },
  { name: 'ai.sessions.admin.list', call: (o) => SL.ai.sessions.admin.list({ collectionId: C, appId: 'a1', ...o }) },
  { name: 'ai.sessions.list', call: (o) => SL.ai.sessions.list({ collectionId: C, appId: 'a1', ...o }) },

  // ── dpp.ts ─────────────────────────────────────────────────────────────────────────────────────
  { name: 'dpp.admin.groups', whole: true, call: () => SL.dpp.admin.groups({ collectionId: C }) },
  { name: 'dpp.passports.admin.list', call: (o) => SL.dpp.passports.admin.list({ collectionId: C, productId: 'p1', status: 'active', ...o }) },
  { name: 'dpp.passports.admin.versions', call: (o) => SL.dpp.passports.admin.versions({ ...o, collectionId: C, passportId: 'x1' }) },
  { name: 'dpp.registry.admin.list', whole: true, call: () => SL.dpp.registry.admin.list({ collectionId: C }) },
  { name: 'dpp.tasks.admin.list', call: (o) => SL.dpp.tasks.admin.list({ ...o, collectionId: C, env: 'acc' }) },

  // ── files.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'files.admin.list', call: (o) => SL.files.admin.list({ collectionId: C, origin: 'fetched', appId: 'a1', ...o }) },

  // ── functions.ts ─────────────────────────────────────────────────────────────
  // One route for an app's functions, one for a named release channel, one (older) for every app's.
  { name: 'functions.list', whole: true, call: () => SL.functions.list({ collectionId: C, appId: 'a1' }) },
  { name: 'functions.list (channel)', whole: true, call: () => SL.functions.list({ collectionId: C, appId: 'a1', channel: 'beta' }) },
  { name: 'functions.list (no app)', whole: true, call: () => { const was = getAppContext(); setAppContext(undefined); return SL.functions.list({ collectionId: C }).finally(() => setAppContext(was)) } },

  // ── integrations.ts ────────────────────────────────────────────────────────────────────────────
  { name: 'integrations.admin.getHealth', whole: true, call: () => SL.integrations.admin.getHealth({ collectionId: C }) },
  { name: 'integrations.listConnectorActions', whole: true, call: () => SL.integrations.listConnectorActions({ collectionId: C, appId: 'a1' }) },
  { name: 'integrations.admin.listLibrary', whole: true, call: () => SL.integrations.admin.listLibrary({ collectionId: C }) },
  { name: 'integrations.admin.listConnectors', whole: true, call: () => SL.integrations.admin.listConnectors({ collectionId: C }) },
  { name: 'integrations.admin.listEntityRuns', call: (o) => SL.integrations.admin.listEntityRuns({ ...o, collectionId: C, entityId: 'p1' }) },
  { name: 'integrations.admin.listFailed', call: (o) => SL.integrations.admin.listFailed({ collectionId: C, flowId: 'f1', status: 'dead', ...o }) },
  { name: 'integrations.admin.listFlows', call: (o) => SL.integrations.admin.listFlows({ collectionId: C, direction: 'outbound', status: 'active', ...o }) },
  { name: 'integrations.admin.listRecordTypes', whole: true, call: () => SL.integrations.admin.listRecordTypes({ collectionId: C }) },
  { name: 'integrations.admin.listRunItems', call: (o) => SL.integrations.admin.listRunItems({ collectionId: C, flowId: 'f1', runId: 'r1', status: 'failed', ...o }) },
  { name: 'integrations.admin.listRuns', call: (o) => SL.integrations.admin.listRuns({ collectionId: C, flowId: 'f1', status: 'failed', trigger: 'manual', entityId: 'p1', ...o }) },

  // ── knowledge.ts ───────────────────────────────────────────────────────────────────────────────
  { name: 'knowledge.admin.listSets', call: (o) => SL.knowledge.admin.listSets({ ...o, collectionId: C }) },
  { name: 'knowledge.admin.listSources', call: (o) => SL.knowledge.admin.listSources({ ...o, collectionId: C, set: 'manuals' }) },
  { name: 'knowledge.search', call: (o) => SL.knowledge.search({ collectionId: C, filters: { productId: 'p1' }, ...o }), opts: { q: 'descale' } },
  { name: 'knowledge.admin.search', call: (o) => SL.knowledge.admin.search({ collectionId: C, sets: ['manuals'], ...o }), opts: { q: 'descale' } },

  // ── location.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'locations.admin.search', call: (o) => SL.locations.admin.search({ collectionId: C, countryCode: 'GB', ...o }), opts: { q: 'islay', orderBy: [{ countryName: 'desc' }] } },

  // ── partner.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'partners.admin.claimSets', call: (o) => SL.partners.admin.claimSets('p1', o) },
  { name: 'partners.admin.list', call: (o) => SL.partners.admin.list(o) },
  { name: 'partners.admin.resolveTags', whole: true, call: () => SL.partners.admin.resolveTags({ partnerId: 'p1', uid: '04A1B2C3D4E5F6' }) },
  { name: 'partners.admin.tagAttempts', call: (o) => SL.partners.admin.tagAttempts({ ...o, partnerId: 'p1', uid: '04A1B2C3D4E5F6' }) },

  // ── payments.ts ──────────────────────────────────────────────────────────────
  { name: 'payments.admin.intents', call: (o) => SL.payments.admin.intents({ collectionId: C, appId: 'a1', ...o }), opts: { from: DAY } },

  // ── secrets.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'secrets.admin.list', whole: true, call: () => SL.secrets.admin.list({ collectionId: C, purpose: 'integration' }) },
  { name: 'secrets.admin.listOwn', whole: true, call: () => SL.secrets.admin.listOwn({ collectionId: C, appId: 'a1' }) },

  // ── serviceAccounts.ts ─────────────────────────────────────────────────────────────────────────
  { name: 'serviceAccounts.admin.list', call: (o) => SL.serviceAccounts.admin.list({ ...o, collectionId: C }) },
]
