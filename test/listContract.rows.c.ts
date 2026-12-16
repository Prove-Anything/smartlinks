// Rows for test/listContract.test.ts (see listContract.table.ts for what a row is).
import * as SL from '../src/api'
import type { Row } from './listContract.table'
import { getAppContext, setAppContext } from '../src/http'

const C = 'c1'
const DAY = '2026-11-01T00:00:00Z'
const END = '2026-11-30T00:00:00Z'

export const ROWS_C: Row[] = [
  // ── adminCards.ts ──────────────────────────────────────────────────────────────────────────────
  { name: 'adminCards.list', whole: true, call: () => SL.adminCards.list({ collectionId: C }) },

  // ── ai.ts ──────────────────────────────────────────────────────────────────────────────────────
  { name: 'ai.agent.listTools', whole: true, call: () => SL.ai.agent.listTools(C, { allowCapabilities: 'read', only: 'knowledge.search' }) },
  { name: 'ai.skills.list', whole: true, call: () => SL.ai.skills.list(C) },
  { name: 'ai.sessions.list', call: (o) => SL.ai.sessions.list(C, { appId: 'a1', ...o }) },
  { name: 'ai.public.sessions.list', call: (o) => SL.ai.public.sessions.list(C, { appId: 'a1', ...o }) },

  // ── dpp.ts ─────────────────────────────────────────────────────────────────────────────────────
  { name: 'dpp.groups', whole: true, call: () => SL.dpp.groups({ collectionId: C }) },
  { name: 'dpp.passports.list', call: (o) => SL.dpp.passports.list({ collectionId: C, productId: 'p1', status: 'active', ...o }) },
  { name: 'dpp.passports.versions', call: (o) => SL.dpp.passports.versions({ ...o, collectionId: C, passportId: 'x1' }) },
  { name: 'dpp.registry.list', whole: true, call: () => SL.dpp.registry.list({ collectionId: C }) },
  { name: 'dpp.tasks.list', call: (o) => SL.dpp.tasks.list({ ...o, collectionId: C, env: 'acc' }) },

  // ── files.ts ───────────────────────────────────────────────────────────────────────────────────
  { name: 'files.list', call: (o) => SL.files.list({ collectionId: C, origin: 'fetched', appId: 'a1', ...o }) },

  // ── functions.ts ─────────────────────────────────────────────────────────────
  // One route for an app's functions, one for a named release channel, one (older) for every app's.
  { name: 'functions.list', whole: true, call: () => SL.functions.list({ collectionId: C, appId: 'a1' }) },
  { name: 'functions.list (channel)', whole: true, call: () => SL.functions.list({ collectionId: C, appId: 'a1', channel: 'beta' }) },
  { name: 'functions.list (no app)', whole: true, call: () => { const was = getAppContext(); setAppContext(undefined); return SL.functions.list({ collectionId: C }).finally(() => setAppContext(was)) } },

  // ── integrations.ts ────────────────────────────────────────────────────────────────────────────
  { name: 'integrations.getHealth', whole: true, call: () => SL.integrations.getHealth({ collectionId: C }) },
  { name: 'integrations.listConnectorActions', whole: true, call: () => SL.integrations.listConnectorActions({ collectionId: C, appId: 'a1' }) },
  { name: 'integrations.listLibrary', whole: true, call: () => SL.integrations.listLibrary({ collectionId: C }) },
  { name: 'integrations.listConnectors', whole: true, call: () => SL.integrations.listConnectors({ collectionId: C }) },
  { name: 'integrations.listEntityRuns', call: (o) => SL.integrations.listEntityRuns({ ...o, collectionId: C, entityId: 'p1' }) },
  { name: 'integrations.listFailed', call: (o) => SL.integrations.listFailed({ collectionId: C, flowId: 'f1', status: 'dead', ...o }) },
  { name: 'integrations.listFlows', call: (o) => SL.integrations.listFlows({ collectionId: C, direction: 'outbound', status: 'active', ...o }) },
  { name: 'integrations.listRecordTypes', whole: true, call: () => SL.integrations.listRecordTypes({ collectionId: C }) },
  { name: 'integrations.listRunItems', call: (o) => SL.integrations.listRunItems({ collectionId: C, flowId: 'f1', runId: 'r1', status: 'failed', ...o }) },
  { name: 'integrations.listRuns', call: (o) => SL.integrations.listRuns({ collectionId: C, flowId: 'f1', status: 'failed', trigger: 'manual', entityId: 'p1', ...o }) },

  // ── knowledge.ts ───────────────────────────────────────────────────────────────────────────────
  { name: 'knowledge.listSets', call: (o) => SL.knowledge.listSets({ ...o, collectionId: C }) },
  { name: 'knowledge.listSources', call: (o) => SL.knowledge.listSources({ ...o, collectionId: C, set: 'manuals' }) },
  { name: 'knowledge.publicSearch', call: (o) => SL.knowledge.publicSearch({ collectionId: C, filters: { productId: 'p1' }, ...o }), opts: { q: 'descale' } },
  { name: 'knowledge.search', call: (o) => SL.knowledge.search({ collectionId: C, sets: ['manuals'], ...o }), opts: { q: 'descale' } },

  // ── location.ts ────────────────────────────────────────────────────────────────────────────────
  { name: 'locations.search', call: (o) => SL.locations.search({ collectionId: C, countryCode: 'GB', ...o }), opts: { q: 'islay', orderBy: [{ countryName: 'desc' }] } },

  // ── partner.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'partners.claimSets', call: (o) => SL.partners.claimSets('p1', o) },
  { name: 'partners.list', call: (o) => SL.partners.list(o) },
  { name: 'partners.resolveTags', whole: true, call: () => SL.partners.resolveTags({ partnerId: 'p1', uid: '04A1B2C3D4E5F6' }) },
  { name: 'partners.tagAttempts', call: (o) => SL.partners.tagAttempts({ ...o, partnerId: 'p1', uid: '04A1B2C3D4E5F6' }) },

  // ── payments.ts ──────────────────────────────────────────────────────────────
  { name: 'payments.admin.intents', call: (o) => SL.payments.admin.intents({ collectionId: C, appId: 'a1', ...o }), opts: { from: DAY } },

  // ── secrets.ts ─────────────────────────────────────────────────────────────────────────────────
  { name: 'secrets.list', whole: true, call: () => SL.secrets.list({ collectionId: C, purpose: 'integration' }) },
  { name: 'secrets.listOwn', whole: true, call: () => SL.secrets.listOwn({ collectionId: C, appId: 'a1' }) },

  // ── serviceAccounts.ts ─────────────────────────────────────────────────────────────────────────
  { name: 'serviceAccounts.list', call: (o) => SL.serviceAccounts.list({ ...o, collectionId: C }) },
]
