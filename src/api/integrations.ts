// src/api/integrations.ts
//
// Integration flow management + execution. Flows model input/output pipelines
// (inbound: fetch external -> write entity; outbound: read entity -> transform ->
// send). Credentials live in the secret store (see the `secrets` namespace); a flow
// only carries an opaque credentialRef in config.connection.auth.
//
// Endpoints: /admin/collection/:collectionId/integrations/flows

import { request, post, put, del } from "../http"
import type {
  IntegrationFlow,
  CreateFlowInput,
  UpdateFlowInput,
  ListFlowsQuery,
  FlowList,
  RunFlowInput,
  RunFlowResult,
  RunFlowSummary,
  RunFlowEnqueued,
  RecordTypesResponse,
  FlowRun,
  ListRunsQuery,
  RunList,
  ListRunItemsQuery,
  RunItemList,
  LoggingWindow,
  SetLoggingInput,
  InstalledConnector,
  SaveConnectorInstallationInput,
  ConnectorConsoleStep,
  ConnectorConnectSession,
  ConnectorOAuthApp,
  SaveConnectorOAuthAppInput,
  LibraryPiece,
  LibraryFieldOptions,
  FailedRecordList,
  FlowHealth,
  IntegrationHealth,
  ProductLineage,
} from "../types/integrations"

function enc(v: string) { return encodeURIComponent(v) }
function encodeQuery(params: Record<string, any> = {}): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue
    search.set(key, typeof value === "boolean" ? (value ? "true" : "false") : String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ""
}

export namespace integrations {
  const base = (collectionId: string) =>
    `/admin/collection/${enc(collectionId)}/integrations/flows`

  /** List flows in a collection. GET /integrations/flows */
  export async function listFlows(collectionId: string, query: ListFlowsQuery = {}): Promise<FlowList> {
    return request<FlowList>(`${base(collectionId)}${encodeQuery(query as any)}`)
  }

  /**
   * Discover the app-record types present in a collection + which app owns each
   * (introspected), for picking a sub-record source/trigger.
   * GET /integrations/record-types
   */
  export async function listRecordTypes(collectionId: string): Promise<RecordTypesResponse> {
    return request<RecordTypesResponse>(`/admin/collection/${enc(collectionId)}/integrations/record-types`)
  }

  /** Create a flow. POST /integrations/flows */
  export async function createFlow(collectionId: string, input: CreateFlowInput): Promise<IntegrationFlow> {
    return post<IntegrationFlow>(base(collectionId), input)
  }

  /** Get one flow. GET /integrations/flows/:id */
  export async function getFlow(collectionId: string, id: string): Promise<IntegrationFlow> {
    return request<IntegrationFlow>(`${base(collectionId)}/${enc(id)}`)
  }

  /** Update whitelisted fields. PUT /integrations/flows/:id */
  export async function updateFlow(collectionId: string, id: string, input: UpdateFlowInput): Promise<IntegrationFlow> {
    return put<IntegrationFlow>(`${base(collectionId)}/${enc(id)}`, input)
  }

  /** Soft-delete a flow. DELETE /integrations/flows/:id */
  export async function deleteFlow(collectionId: string, id: string): Promise<{ deleted: boolean }> {
    return del<{ deleted: boolean }>(`${base(collectionId)}/${enc(id)}`)
  }

  /**
   * Run a flow now. POST /integrations/flows/:id/run
   *   - inline (default): resolves and returns the run summary.
   *   - options.async: enqueue on the worker, returns { enqueued: true }.
   * Pass options.entityId to run for a single source entity.
   */
  export async function runFlow(
    collectionId: string,
    id: string,
    options: RunFlowInput & { async?: boolean } = {}
  ): Promise<RunFlowResult> {
    const { async: runAsync, ...body } = options
    const qs = runAsync ? "?async=true" : ""
    return post<RunFlowResult>(`${base(collectionId)}/${enc(id)}/run${qs}`, body)
  }

  /** Type guard: the run executed inline and returned a summary. */
  export function isRunSummary(r: RunFlowResult): r is RunFlowSummary {
    return (r as RunFlowSummary).status !== undefined
  }

  /** Type guard: the run was enqueued (async). */
  export function isRunEnqueued(r: RunFlowResult): r is RunFlowEnqueued {
    return (r as RunFlowEnqueued).enqueued === true
  }

  // --- Run logs -----------------------------------------------------------
  // A run row is written for every execution (manual, event, scheduled, test). Per-record
  // request/response detail is captured only while enhanced logging is active for the
  // connection (see setLogging); otherwise runs carry metadata only.

  /** List a flow's runs, newest first. GET /integrations/flows/:id/runs */
  export async function listRuns(collectionId: string, flowId: string, query: ListRunsQuery = {}): Promise<RunList> {
    return request<RunList>(`${base(collectionId)}/${enc(flowId)}/runs${encodeQuery(query as any)}`)
  }

  /** Get one run's summary. GET /integrations/flows/:id/runs/:runId */
  export async function getRun(collectionId: string, flowId: string, runId: string): Promise<FlowRun> {
    return request<FlowRun>(`${base(collectionId)}/${enc(flowId)}/runs/${enc(runId)}`)
  }

  /**
   * List a run's per-record items. GET /integrations/flows/:id/runs/:runId/items
   * `request`/`response` are populated only for items captured while enhanced logging
   * was active (and before the 24h body purge).
   */
  export async function listRunItems(
    collectionId: string, flowId: string, runId: string, query: ListRunItemsQuery = {}
  ): Promise<RunItemList> {
    return request<RunItemList>(`${base(collectionId)}/${enc(flowId)}/runs/${enc(runId)}/items${encodeQuery(query as any)}`)
  }

  /** Every run touching an entity (e.g. a product), across flows. GET /integrations/runs/entity/:entityId */
  export async function listEntityRuns(collectionId: string, entityId: string, query: { limit?: number } = {}): Promise<RunList> {
    return request<RunList>(`/admin/collection/${enc(collectionId)}/integrations/runs/entity/${enc(entityId)}${encodeQuery(query as any)}`)
  }

  // --- Enhanced logging window (per connection) ---------------------------
  // Full request/response capture is off by default. Turn it on for a connection while
  // debugging; it applies to every flow on that connection and auto-expires (or runs until
  // cancelled). Bodies are redacted at capture and purged after 24h.

  /** Is enhanced logging active for a connection? GET /integrations/logging/:connectionId */
  export async function getLogging(collectionId: string, connectionId: string): Promise<{ window: LoggingWindow | null }> {
    return request<{ window: LoggingWindow | null }>(
      `/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`
    )
  }

  /** Enable enhanced logging. POST /integrations/logging/:connectionId (omit ttlMinutes = until cancelled) */
  export async function setLogging(collectionId: string, connectionId: string, input: SetLoggingInput = {}): Promise<{ window: LoggingWindow }> {
    return post<{ window: LoggingWindow }>(
      `/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`, input
    )
  }

  // --- Failed records + resume -----------------------------------------------
  // A failed record is retried on its own with backoff; a permanent failure, or one out of attempts, is
  // 'dead' and waits for someone to retry it (or for the record to change).

  /** A flow's failed / dead records. GET /integrations/flows/:id/failed */
  export async function listFailed(
    collectionId: string,
    flowId: string,
    query: { status?: 'failed' | 'dead'; limit?: number; cursor?: string } = {}
  ): Promise<FailedRecordList> {
    return request<FailedRecordList>(`${base(collectionId)}/${enc(flowId)}/failed${encodeQuery(query)}`)
  }

  /** Retry failed / dead records now (all of them when `ids` is omitted). POST /integrations/flows/:id/failed/retry */
  export async function retryFailed(collectionId: string, flowId: string, ids?: string[]): Promise<{ retrying: number }> {
    return post<{ retrying: number }>(`${base(collectionId)}/${enc(flowId)}/failed/retry`, ids ? { ids } : {})
  }

  // --- Health + lineage ---------------------------------------------------------

  /** Every flow at a glance: paused?, running?, last 24h, backlog. GET /integrations/health */
  export async function getHealth(collectionId: string): Promise<IntegrationHealth> {
    return request<IntegrationHealth>(`/admin/collection/${enc(collectionId)}/integrations/health`)
  }

  /** One flow's health. GET /integrations/flows/:id/health */
  export async function getFlowHealth(collectionId: string, flowId: string): Promise<FlowHealth> {
    return request<FlowHealth>(`${base(collectionId)}/${enc(flowId)}/health`)
  }

  /**
   * Where a product's data came from (the provider record, when it was fetched and imported, by which
   * run, with the current mapping or an older one) and where it went (each outbound flow's last
   * delivery). `payload: true` includes the provider records as received.
   * GET /integrations/lineage/product/:productId
   */
  export async function getProductLineage(collectionId: string, productId: string, opts: { payload?: boolean } = {}): Promise<ProductLineage> {
    return request<ProductLineage>(`/admin/collection/${enc(collectionId)}/integrations/lineage/product/${enc(productId)}${opts.payload ? '?payload=1' : ''}`)
  }

  /** Resume a flow that paused itself (circuit open): held records go out now. POST /integrations/flows/:id/resume */
  export async function resumeFlow(collectionId: string, flowId: string): Promise<{ resumed: boolean }> {
    return post<{ resumed: boolean }>(`${base(collectionId)}/${enc(flowId)}/resume`, {})
  }

  /** Cancel enhanced logging now. DELETE /integrations/logging/:connectionId */
  export async function cancelLogging(collectionId: string, connectionId: string): Promise<{ canceled: boolean }> {
    return del<{ canceled: boolean }>(
      `/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`
    )
  }

  // --- Connectors (docs/connectors.md) ------------------------------------
  // Connector apps installed on the collection: their declared contract, the installation's
  // non-secret settings, and which secrets are set. Secrets themselves go through
  // `secrets.put(collectionId, name, value, { appId })` for the connector's appId.

  const connectorsBase = (collectionId: string) =>
    `/admin/collection/${enc(collectionId)}/integrations/connectors`

  /** The collection's installed connector apps. GET /integrations/connectors */
  export async function listConnectors(collectionId: string): Promise<{ connectors: InstalledConnector[] }> {
    return request<{ connectors: InstalledConnector[] }>(connectorsBase(collectionId))
  }

  /** Save a connector's non-secret Connect-form values and/or settings. PUT /integrations/connectors/:appId/installation */
  export async function saveConnectorInstallation(
    collectionId: string,
    appId: string,
    input: SaveConnectorInstallationInput
  ): Promise<{ installation: { connection: Record<string, unknown>; settings: Record<string, unknown> } }> {
    return put(`${connectorsBase(collectionId)}/${enc(appId)}/installation`, input)
  }

  /**
   * Start connecting an account to a connector that signs in with OAuth (`connection.auth.method`
   * 'oauth2'). Returns a short-lived session for the provider's sign-in; `reconnect: true` signs in again
   * on the existing connection. POST /integrations/connectors/:appId/connect
   */
  export async function startConnectorConnect(
    collectionId: string,
    appId: string,
    opts: { reconnect?: boolean } = {}
  ): Promise<ConnectorConnectSession> {
    return post<ConnectorConnectSession>(`${connectorsBase(collectionId)}/${enc(appId)}/connect`, opts)
  }

  /**
   * Finish connecting: pass the connection id the sign-in returned. The server checks it was made for
   * this collection and connector before keeping it. POST /integrations/connectors/:appId/connect/complete
   */
  export async function completeConnectorConnect(
    collectionId: string,
    appId: string,
    connectionId: string
  ): Promise<{ installation: InstalledConnector['installation'] }> {
    return post(`${connectorsBase(collectionId)}/${enc(appId)}/connect/complete`, { connectionId })
  }

  /** Disconnect the account signed in to a connector. DELETE /integrations/connectors/:appId/connect */
  export async function disconnectConnector(
    collectionId: string,
    appId: string
  ): Promise<{ installation: InstalledConnector['installation'] }> {
    return del(`${connectorsBase(collectionId)}/${enc(appId)}/connect`)
  }

  /**
   * Save the business's own OAuth app for a connector's provider: the client id and secret it
   * registered with the provider (redirect = `oauthApp.redirectUrl` from `listConnectors`). Connecting
   * then signs in through it. The secret is sent to the sign-in service and never returned; leave it
   * out to keep the saved one. PUT /integrations/connectors/:appId/oauth-app
   */
  export async function saveConnectorOAuthApp(
    collectionId: string,
    appId: string,
    input: SaveConnectorOAuthAppInput
  ): Promise<{ installation: InstalledConnector['installation']; oauthApp: ConnectorOAuthApp }> {
    return put(`${connectorsBase(collectionId)}/${enc(appId)}/oauth-app`, input)
  }

  /**
   * Remove the business's own OAuth app (and an account connected through it).
   * DELETE /integrations/connectors/:appId/oauth-app
   */
  export async function removeConnectorOAuthApp(
    collectionId: string,
    appId: string
  ): Promise<{ installation: InstalledConnector['installation']; oauthApp: ConnectorOAuthApp }> {
    return del(`${connectorsBase(collectionId)}/${enc(appId)}/oauth-app`)
  }

  // --- The integration library (docs/connectors.md, "The integration library") --------------------
  // Ready-made integrations a business adds instead of installing an app: HubSpot, Slack, Xero, Google
  // Sheets… Once added (connector id `lib.<slug>`), one lists, signs in (connect / own OAuth app, or its
  // key as a secret under that id) and runs actions exactly like any connector.

  /** The integrations on offer, and which this collection has added. GET /integrations/connectors/library */
  export async function listLibrary(collectionId: string): Promise<{ pieces: LibraryPiece[] }> {
    return request<{ pieces: LibraryPiece[] }>(`${connectorsBase(collectionId)}/library`)
  }

  /** Add an integration from the library (idempotent). POST /integrations/connectors/library { slug } */
  export async function addLibraryConnector(collectionId: string, slug: string): Promise<{ connector: InstalledConnector }> {
    return post<{ connector: InstalledConnector }>(`${connectorsBase(collectionId)}/library`, { slug })
  }

  /**
   * Remove an integration added from the library: disconnects its account and clears its saved keys.
   * DELETE /integrations/connectors/:appId
   */
  export async function removeLibraryConnector(collectionId: string, appId: string): Promise<{ id: string; deleted: true }> {
    return del<{ id: string; deleted: true }>(`${connectorsBase(collectionId)}/${enc(appId)}`)
  }

  /** One connector in full: a library connector's actions carry their form `fields`. GET /integrations/connectors/:appId */
  export async function getConnector(collectionId: string, appId: string): Promise<{ connector: InstalledConnector }> {
    return request<{ connector: InstalledConnector }>(`${connectorsBase(collectionId)}/${enc(appId)}`)
  }

  /**
   * A library action's `dynamic` field, built from the connected account: a choice field's options, or
   * a `fields` field's fields. Pass the values the form holds so far.
   * POST /integrations/connectors/:appId/actions/:action/options { prop, values }
   */
  export async function connectorActionOptions(
    collectionId: string,
    appId: string,
    action: string,
    prop: string,
    values: Record<string, unknown> = {}
  ): Promise<LibraryFieldOptions> {
    return post<LibraryFieldOptions>(`${connectorsBase(collectionId)}/${enc(appId)}/actions/${enc(action)}/options`, { prop, values })
  }

  /**
   * Which of a library connector's actions admin-side AI agents may use without asking each time (at
   * most 25). PUT /integrations/connectors/:appId/agent-actions { actions }
   */
  export async function setConnectorAgentActions(
    collectionId: string,
    appId: string,
    actions: string[]
  ): Promise<{ connector: InstalledConnector }> {
    return put<{ connector: InstalledConnector }>(`${connectorsBase(collectionId)}/${enc(appId)}/agent-actions`, { actions })
  }

  /**
   * Run a connector step from the console: `testConnection` → ConnectorTestResult, `describeTarget` →
   * ConnectorTargetSchema, `sample` → ConnectorRecords, and dry runs of `shape` ({ records }) →
   * ConnectorShapeResult and `serialize` ({ documents }) → ConnectorSerializeResult.
   * The server adds the installation; pass `flowId` to layer that flow's settings.
   * POST /integrations/connectors/:appId/steps/:step
   */
  export async function runConnectorStep<T = unknown>(
    collectionId: string,
    appId: string,
    step: ConnectorConsoleStep,
    input: Record<string, unknown> & { flowId?: string } = {}
  ): Promise<T> {
    return post<T>(`${connectorsBase(collectionId)}/${enc(appId)}/steps/${enc(step)}`, input)
  }

  /**
   * Invoke a connector ACTION from the console (any visibility): redeem, enrol, adjust points, issue a
   * coupon… The connector's function runs with its own credentials and is told who asked.
   * POST /integrations/connectors/:appId/actions/:action { input }
   */
  export async function runConnectorAction<T = unknown>(
    collectionId: string,
    appId: string,
    action: string,
    input: Record<string, unknown> = {}
  ): Promise<T> {
    return post<T>(`${connectorsBase(collectionId)}/${enc(appId)}/actions/${enc(action)}`, { input })
  }

  /**
   * PUBLIC (the Hub, a site): the connector actions the caller may invoke — those declared `public`,
   * plus `member` ones when signed in.
   * GET /public/collection/:collectionId/connectors/:appId/actions
   */
  export async function listConnectorActions(
    collectionId: string,
    appId: string
  ): Promise<{ actions: Array<{ name: string; title: string; description?: string; visibility: 'public' | 'member' | 'admin'; input?: Record<string, unknown>; output?: Record<string, unknown> }> }> {
    return request(`/public/collection/${enc(collectionId)}/connectors/${enc(appId)}/actions`)
  }

  /**
   * PUBLIC (the Hub, a site): invoke a connector action — e.g. redeem a reward for the signed-in member.
   * 401 SIGN_IN_REQUIRED for a `member` action without a session; 403 for an admin-only one;
   * 400 with `missing[]` when a required input is absent.
   * POST /public/collection/:collectionId/connectors/:appId/actions/:action { input }
   */
  export async function callConnectorAction<T = unknown>(
    collectionId: string,
    appId: string,
    action: string,
    input: Record<string, unknown> = {}
  ): Promise<T> {
    return post<T>(`/public/collection/${enc(collectionId)}/connectors/${enc(appId)}/actions/${enc(action)}`, { input })
  }
}
