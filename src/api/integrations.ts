// src/api/integrations.ts
//
// Integration flow management + execution. Flows model input/output pipelines
// (inbound: fetch external -> write entity; outbound: read entity -> transform ->
// send). Credentials live in the secret store (see the `secrets` namespace); a flow
// only carries an opaque credentialRef in config.connection.auth.
//
// Endpoints: /admin/collection/:collectionId/integrations/flows

import { checkArgs } from "../args"
import { request, post, put, del } from "../http"
import type {
  IntegrationFlow,
  CreateFlowInput,
  UpdateFlowInput,
  ListFlowsQuery,
  RunFlowInput,
  RunFlowResult,
  RunFlowSummary,
  RunFlowEnqueued,
  RecordTypeInfo,
  FlowRun,
  FlowRunItem,
  ListRunsQuery,
  ListRunItemsQuery,
  LoggingWindow,
  SetLoggingInput,
  InstalledConnector,
  SaveConnectorInstallationInput,
  ConnectorConsoleStep,
  FailedRecord,
  FlowDirection,
  ConnectorConnectSession,
  ConnectorOAuthApp,
  SaveConnectorOAuthAppInput,
  LibraryPiece,
  LibraryFieldOptions,
  FlowHealth,
  IntegrationHealth,
  ProductLineage,
} from "../types/integrations"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

function enc(v: string) { return encodeURIComponent(v) }

/** Flows that copy data between a collection and outside systems: define, run and watch them. */
export namespace integrations {
  const base = (collectionId: string) =>
    `/admin/collection/${enc(collectionId)}/integrations/flows`

  /** Type guard: the run executed inline and returned a summary. */
  export function isRunSummary(r: RunFlowResult): r is RunFlowSummary {
    return (r as RunFlowSummary).status !== undefined
  }

  /** Type guard: the run was enqueued (async). */
  export function isRunEnqueued(r: RunFlowResult): r is RunFlowEnqueued {
    return (r as RunFlowEnqueued).enqueued === true
  }

  // --- Connectors (docs/connectors.md) ------------------------------------
  // Connector apps installed on the collection: their declared contract, the installation's
  // non-secret settings, and which secrets are set. Secrets themselves go through
  // `secrets.admin.setValue(name, { collectionId, value, appId })` for the connector's appId.

  const connectorsBase = (collectionId: string) =>
    `/admin/collection/${enc(collectionId)}/integrations/connectors`

  /**
   * PUBLIC (the Hub, a site): the connector actions the caller may invoke — those declared `public`,
   * plus `member` ones when signed in. A fixed set: always all of them in one answer, so it takes no
   * `limit` or `cursor`.
   * GET /public/collection/:collectionId/connectors/:appId/actions
   *
   * @example
   * ```typescript
   * const { items } = await integrations.listConnectorActions({ collectionId: 'coll_123', appId: 'sessionm' })
   * const canRedeem = items.some((a) => a.name === 'redeem')
   * ```
   */
  export async function listConnectorActions(params: { collectionId: string; appId: string }
  ): Promise<ListResult<{ name: string; title: string; description?: string; visibility: 'public' | 'member' | 'admin'; input?: Record<string, unknown>; output?: Record<string, unknown> }>> {
    checkArgs("integrations.listConnectorActions({ collectionId, appId })", arguments, false)
    const { collectionId, appId } = params
    return request(`/public/collection/${enc(collectionId)}/connectors/${enc(appId)}/actions`)
  }

  /**
   * PUBLIC (the Hub, a site): invoke a connector action — e.g. redeem a reward for the signed-in member.
   * 401 SIGN_IN_REQUIRED for a `member` action without a session; 403 for an admin-only one;
   * 400 with `missing[]` when a required input is absent.
   * POST /public/collection/:collectionId/connectors/:appId/actions/:action { input }
   */
  export async function callConnectorAction<T = unknown>(appId: string, params: { collectionId: string; action: string } & Record<string, unknown>
  ): Promise<T> {
    checkArgs("integrations.callConnectorAction(appId, { collectionId, action, … })", arguments, true)
    const { collectionId, action, ...input } = params
    return post<T>(`/public/collection/${enc(collectionId)}/connectors/${enc(appId)}/actions/${enc(action)}`, { input })
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * List flows in a collection, a page at a time (`limit` and `cursor`; 50 unless you say otherwise).
     * GET /integrations/flows
     *
     * @example
     * ```typescript
     * let page = await integrations.admin.listFlows({ collectionId: 'coll_123', direction: 'outbound', status: 'active' })
     * while (page.nextCursor) {
     *   page = await integrations.admin.listFlows({ collectionId: 'coll_123', direction: 'outbound', status: 'active', cursor: page.nextCursor })
     * }
     * ```
     */
    export async function listFlows(params: { collectionId: string } & ListFlowsQuery): Promise<ListResult<IntegrationFlow>> {
      checkArgs("integrations.admin.listFlows({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      return request<ListResult<IntegrationFlow>>(`${base(collectionId)}${listQuery(query)}`)
    }

    /**
     * Discover the app-record types present in a collection + which app owns each
     * (introspected), for picking a sub-record source/trigger. A fixed set: always all of them in one
     * answer, so it takes no `limit` or `cursor`.
     * GET /integrations/record-types
     *
     * @example
     * ```typescript
     * const { items } = await integrations.admin.listRecordTypes({ collectionId: 'coll_123' })
     * // items: [{ appId: 'warranty', recordType: 'claim', count: 42 }, …]
     * ```
     */
    export async function listRecordTypes(params: { collectionId: string }): Promise<ListResult<RecordTypeInfo>> {
      checkArgs("integrations.admin.listRecordTypes({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<ListResult<RecordTypeInfo>>(`/admin/collection/${enc(collectionId)}/integrations/record-types`)
    }

    /** Create a flow. POST /integrations/flows */
    export async function createFlow(params: { collectionId: string } & CreateFlowInput): Promise<IntegrationFlow> {
      checkArgs("integrations.admin.createFlow({ collectionId, … })", arguments, false)
      const { collectionId, ...input } = params
      return post<IntegrationFlow>(base(collectionId), input)
    }

    /** Get one flow. GET /integrations/flows/:id */
    export async function getFlow(id: string, params: { collectionId: string }): Promise<IntegrationFlow> {
      checkArgs("integrations.admin.getFlow(id, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<IntegrationFlow>(`${base(collectionId)}/${enc(id)}`)
    }

    /** Update whitelisted fields. PUT /integrations/flows/:id */
    export async function updateFlow(id: string, params: { collectionId: string } & UpdateFlowInput): Promise<IntegrationFlow> {
      checkArgs("integrations.admin.updateFlow(id, { collectionId, … })", arguments, true)
      const { collectionId, ...input } = params
      return put<IntegrationFlow>(`${base(collectionId)}/${enc(id)}`, input)
    }

    /** Soft-delete a flow. DELETE /integrations/flows/:id */
    export async function removeFlow(id: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("integrations.admin.removeFlow(id, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${base(collectionId)}/${enc(id)}`)
    }

    /**
     * Run a flow now. POST /integrations/flows/:id/run
     *   - inline (default): resolves and returns the run summary.
     *   - options.async: enqueue on the worker, returns { enqueued: true }.
     * Pass options.entityId to run for a single source entity.
     */
    export async function runFlow(id: string, params: { collectionId: string } & (RunFlowInput & { async?: boolean })
    ): Promise<RunFlowResult> {
      checkArgs("integrations.admin.runFlow(id, { collectionId, … })", arguments, true)
      const { collectionId, ...options } = params
      const { async: runAsync, ...body } = options
      const qs = runAsync ? "?async=true" : ""
      return post<RunFlowResult>(`${base(collectionId)}/${enc(id)}/run${qs}`, body)
    }

    // --- Run logs -----------------------------------------------------------
    // A run row is written for every execution (manual, event, scheduled, test). Per-record
    // request/response detail is captured only while enhanced logging is active for the
    // connection (see setLogging); otherwise runs carry metadata only.

    /**
     * List a flow's runs, newest first. GET /integrations/flows/:id/runs
     *
     * @example
     * ```typescript
     * let page = await integrations.admin.listRuns({ collectionId: 'coll_123', flowId, status: 'failed', limit: 50 })
     * while (page.nextCursor) {
     *   page = await integrations.admin.listRuns({ collectionId: 'coll_123', flowId, status: 'failed', limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    export async function listRuns(params: { collectionId: string; flowId: string } & ListRunsQuery): Promise<ListResult<FlowRun>> {
      checkArgs("integrations.admin.listRuns({ collectionId, flowId, … })", arguments, false)
      const { collectionId, flowId, ...query } = params
      return request<ListResult<FlowRun>>(`${base(collectionId)}/${enc(flowId)}/runs${listQuery(query)}`)
    }

    /** Get one run's summary. GET /integrations/flows/:id/runs/:runId */
    export async function getRun(runId: string, params: { collectionId: string; flowId: string }): Promise<FlowRun> {
      checkArgs("integrations.admin.getRun(runId, { collectionId, flowId })", arguments, true)
      const { collectionId, flowId } = params
      return request<FlowRun>(`${base(collectionId)}/${enc(flowId)}/runs/${enc(runId)}`)
    }

    /**
     * List a run's per-record items. GET /integrations/flows/:id/runs/:runId/items
     * `request`/`response` are populated only for items captured while enhanced logging
     * was active (and before the 24h body purge).
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await integrations.admin.listRunItems({ collectionId: 'coll_123', flowId, runId, status: 'failed', limit: 100 })
     * ```
     */
    export async function listRunItems(params: { collectionId: string; flowId: string; runId: string } & ListRunItemsQuery
    ): Promise<ListResult<FlowRunItem>> {
      checkArgs("integrations.admin.listRunItems({ collectionId, flowId, runId, … })", arguments, false)
      const { collectionId, flowId, runId, ...query } = params
      return request<ListResult<FlowRunItem>>(`${base(collectionId)}/${enc(flowId)}/runs/${enc(runId)}/items${listQuery(query)}`)
    }

    /**
     * Every run touching an entity (e.g. a product), across flows, newest first. A page at a time:
     * `limit` says how many, `cursor` is the previous page's `nextCursor`.
     * GET /integrations/runs/entity/:entityId
     *
     * @example
     * ```typescript
     * let page = await integrations.admin.listEntityRuns({ collectionId: 'coll_123', entityId: productId, limit: 20 })
     * while (page.nextCursor) {
     *   page = await integrations.admin.listEntityRuns({ collectionId: 'coll_123', entityId: productId, limit: 20, cursor: page.nextCursor })
     * }
     * ```
     */
    export async function listEntityRuns(params: { collectionId: string; entityId: string } & ListOptions): Promise<ListResult<FlowRun>> {
      checkArgs("integrations.admin.listEntityRuns({ collectionId, entityId, … })", arguments, false)
      const { collectionId, entityId, ...query } = params
      return request<ListResult<FlowRun>>(`/admin/collection/${enc(collectionId)}/integrations/runs/entity/${enc(entityId)}${listQuery(query)}`)
    }

    // --- Enhanced logging window (per connection) ---------------------------
    // Full request/response capture is off by default. Turn it on for a connection while
    // debugging; it applies to every flow on that connection and auto-expires (or runs until
    // cancelled). Bodies are redacted at capture and purged after 24h.

    /** Is enhanced logging active for a connection? GET /integrations/logging/:connectionId */
    export async function getLogging(connectionId: string, params: { collectionId: string }): Promise<{ window: LoggingWindow | null }> {
      checkArgs("integrations.admin.getLogging(connectionId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<{ window: LoggingWindow | null }>(
        `/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`
      )
    }

    /** Enable enhanced logging. POST /integrations/logging/:connectionId (omit ttlMinutes = until cancelled) */
    export async function setLogging(connectionId: string, params: { collectionId: string } & SetLoggingInput): Promise<{ window: LoggingWindow }> {
      checkArgs("integrations.admin.setLogging(connectionId, { collectionId, … })", arguments, true)
      const { collectionId, ...input } = params
      return post<{ window: LoggingWindow }>(
        `/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`, input
      )
    }

    // --- Failed records + resume -----------------------------------------------
    // A failed record is retried on its own with backoff; a permanent failure, or one out of attempts, is
    // 'dead' and waits for someone to retry it (or for the record to change).

    /**
     * A flow's failed / dead records, a page at a time (`limit` and `cursor`), with the flow's
     * `direction` beside the list. GET /integrations/flows/:id/failed
     *
     * @example
     * ```typescript
     * let page = await integrations.admin.listFailed({ collectionId: 'coll_123', flowId, status: 'dead', limit: 100 })
     * page.direction // 'inbound' | 'outbound'
     * while (page.nextCursor) {
     *   page = await integrations.admin.listFailed({ collectionId: 'coll_123', flowId, status: 'dead', limit: 100, cursor: page.nextCursor })
     * }
     * ```
     */
    export async function listFailed(params: { collectionId: string; flowId: string } & (ListOptions & { status?: 'failed' | 'dead' })
    ): Promise<ListResult<FailedRecord> & { direction: FlowDirection }> {
      checkArgs("integrations.admin.listFailed({ collectionId, flowId, … })", arguments, false)
      const { collectionId, flowId, ...query } = params
      return request<ListResult<FailedRecord> & { direction: FlowDirection }>(`${base(collectionId)}/${enc(flowId)}/failed${listQuery(query)}`)
    }

    /** Retry failed / dead records now (all of them when `ids` is omitted). POST /integrations/flows/:id/failed/retry */
    export async function retryFailed(flowId: string, params: { collectionId: string; ids?: string[] }): Promise<{ retrying: number }> {
      checkArgs("integrations.admin.retryFailed(flowId, { collectionId, ids })", arguments, true)
      const { collectionId, ids } = params
      return post<{ retrying: number }>(`${base(collectionId)}/${enc(flowId)}/failed/retry`, ids ? { ids } : {})
    }

    // --- Health + lineage ---------------------------------------------------------

    /**
     * Every flow at a glance: paused?, running?, last 24h, backlog. GET /integrations/health
     * The flows are in `items` (always whole: no `limit` or `cursor`), with `summary` beside them.
     */
    export async function getHealth(params: { collectionId: string }): Promise<IntegrationHealth> {
      checkArgs("integrations.admin.getHealth({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<IntegrationHealth>(`/admin/collection/${enc(collectionId)}/integrations/health`)
    }

    /** One flow's health. GET /integrations/flows/:id/health */
    export async function getFlowHealth(flowId: string, params: { collectionId: string }): Promise<FlowHealth> {
      checkArgs("integrations.admin.getFlowHealth(flowId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<FlowHealth>(`${base(collectionId)}/${enc(flowId)}/health`)
    }

    /**
     * Where a product's data came from (the provider record, when it was fetched and imported, by which
     * run, with the current mapping or an older one) and where it went (each outbound flow's last
     * delivery). `payload: true` includes the provider records as received.
     * GET /integrations/lineage/product/:productId
     */
    export async function getProductLineage(productId: string, params: { collectionId: string } & { payload?: boolean }): Promise<ProductLineage> {
      checkArgs("integrations.admin.getProductLineage(productId, { collectionId, … })", arguments, true)
      const { collectionId, ...opts } = params
      return request<ProductLineage>(`/admin/collection/${enc(collectionId)}/integrations/lineage/product/${enc(productId)}${opts.payload ? '?payload=1' : ''}`)
    }

    /** Resume a flow that paused itself (circuit open): held records go out now. POST /integrations/flows/:id/resume */
    export async function resumeFlow(flowId: string, params: { collectionId: string }): Promise<{ resumed: boolean }> {
      checkArgs("integrations.admin.resumeFlow(flowId, { collectionId })", arguments, true)
      const { collectionId } = params
      return post<{ resumed: boolean }>(`${base(collectionId)}/${enc(flowId)}/resume`, {})
    }

    /** Cancel enhanced logging now. DELETE /integrations/logging/:connectionId */
    export async function cancelLogging(connectionId: string, params: { collectionId: string }): Promise<{ canceled: boolean }> {
      checkArgs("integrations.admin.cancelLogging(connectionId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<{ canceled: boolean }>(
        `/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`
      )
    }

    /**
     * The collection's installed connector apps. A fixed set: always all of them in one answer, so it
     * takes no `limit` or `cursor`. GET /integrations/connectors
     *
     * @example
     * ```typescript
     * const { items } = await integrations.admin.listConnectors({ collectionId: 'coll_123' })
     * ```
     */
    export async function listConnectors(params: { collectionId: string }): Promise<ListResult<InstalledConnector>> {
      checkArgs("integrations.admin.listConnectors({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<ListResult<InstalledConnector>>(connectorsBase(collectionId))
    }

    /** Save a connector's non-secret Connect-form values and/or settings. PUT /integrations/connectors/:appId/installation */
    export async function setConnectorInstallation(appId: string, params: { collectionId: string } & SaveConnectorInstallationInput
    ): Promise<{ installation: { connection: Record<string, unknown>; settings: Record<string, unknown> } }> {
      checkArgs("integrations.admin.setConnectorInstallation(appId, { collectionId, … })", arguments, true)
      const { collectionId, ...input } = params
      return put(`${connectorsBase(collectionId)}/${enc(appId)}/installation`, input)
    }

    /**
     * Start connecting an account to a connector that signs in with OAuth (`connection.auth.method`
     * 'oauth2'). Returns a short-lived session for the provider's sign-in; `reconnect: true` signs in again
     * on the existing connection. POST /integrations/connectors/:appId/connect
     */
    export async function startConnectorConnect(appId: string, params: { collectionId: string } & { reconnect?: boolean }
    ): Promise<ConnectorConnectSession> {
      checkArgs("integrations.admin.startConnectorConnect(appId, { collectionId, … })", arguments, true)
      const { collectionId, ...opts } = params
      return post<ConnectorConnectSession>(`${connectorsBase(collectionId)}/${enc(appId)}/connect`, opts)
    }

    /**
     * Finish connecting: pass the connection id the sign-in returned. The server checks it was made for
     * this collection and connector before keeping it. POST /integrations/connectors/:appId/connect/complete
     */
    export async function completeConnectorConnect(appId: string, params: { collectionId: string; connectionId: string }
    ): Promise<{ installation: InstalledConnector['installation'] }> {
      checkArgs("integrations.admin.completeConnectorConnect(appId, { collectionId, connectionId })", arguments, true)
      const { collectionId, connectionId } = params
      return post(`${connectorsBase(collectionId)}/${enc(appId)}/connect/complete`, { connectionId })
    }

    /** Disconnect the account signed in to a connector. DELETE /integrations/connectors/:appId/connect */
    export async function disconnectConnector(appId: string, params: { collectionId: string }
    ): Promise<{ installation: InstalledConnector['installation'] }> {
      checkArgs("integrations.admin.disconnectConnector(appId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del(`${connectorsBase(collectionId)}/${enc(appId)}/connect`)
    }

    /**
     * Save the business's own OAuth app for a connector's provider: the client id and secret it
     * registered with the provider (redirect = `oauthApp.redirectUrl` from `listConnectors`). Connecting
     * then signs in through it. The secret is sent to the sign-in service and never returned; leave it
     * out to keep the saved one. PUT /integrations/connectors/:appId/oauth-app
     */
    export async function setConnectorOAuthApp(appId: string, params: { collectionId: string } & SaveConnectorOAuthAppInput
    ): Promise<{ installation: InstalledConnector['installation']; oauthApp: ConnectorOAuthApp }> {
      checkArgs("integrations.admin.setConnectorOAuthApp(appId, { collectionId, … })", arguments, true)
      const { collectionId, ...input } = params
      return put(`${connectorsBase(collectionId)}/${enc(appId)}/oauth-app`, input)
    }

    /**
     * Remove the business's own OAuth app (and an account connected through it).
     * DELETE /integrations/connectors/:appId/oauth-app
     */
    export async function removeConnectorOAuthApp(appId: string, params: { collectionId: string }
    ): Promise<{ installation: InstalledConnector['installation']; oauthApp: ConnectorOAuthApp }> {
      checkArgs("integrations.admin.removeConnectorOAuthApp(appId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del(`${connectorsBase(collectionId)}/${enc(appId)}/oauth-app`)
    }

    // --- The integration library (docs/connectors.md, "The integration library") --------------------
    // Ready-made integrations a business adds instead of installing an app: HubSpot, Slack, Xero, Google
    // Sheets… Once added (connector id `lib.<slug>`), one lists, signs in (connect / own OAuth app, or its
    // key as a secret under that id) and runs actions exactly like any connector.

    /**
     * The integrations on offer, and which this collection has added (`added`). A fixed set: always whole, with
     * no `limit` or `cursor`. GET /integrations/connectors/library
     */
    export async function listLibrary(params: { collectionId: string }): Promise<ListResult<LibraryPiece>> {
      checkArgs("integrations.admin.listLibrary({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<ListResult<LibraryPiece>>(`${connectorsBase(collectionId)}/library`)
    }

    /**
     * Add an integration from the library by its `slug` (adding one already added changes nothing). It becomes
     * the connector `lib.<slug>`. POST /integrations/connectors/library
     */
    export async function addLibraryConnector(params: { collectionId: string; slug: string }): Promise<InstalledConnector> {
      checkArgs("integrations.admin.addLibraryConnector({ collectionId, slug })", arguments, false)
      const { collectionId, slug } = params
      const out = await post<{ connector: InstalledConnector }>(`${connectorsBase(collectionId)}/library`, { slug })
      return out.connector
    }

    /**
     * Remove an integration added from the library: disconnects its account and clears its saved keys.
     * DELETE /integrations/connectors/:appId
     */
    export async function removeLibraryConnector(appId: string, params: { collectionId: string }): Promise<Deleted> {
      checkArgs("integrations.admin.removeLibraryConnector(appId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${connectorsBase(collectionId)}/${enc(appId)}`)
    }

    /** One connector in full: a library connector's actions carry their form `fields`. GET /integrations/connectors/:appId */
    export async function getConnector(appId: string, params: { collectionId: string }): Promise<InstalledConnector> {
      checkArgs("integrations.admin.getConnector(appId, { collectionId })", arguments, true)
      const { collectionId } = params
      const out = await request<{ connector: InstalledConnector }>(`${connectorsBase(collectionId)}/${enc(appId)}`)
      return out.connector
    }

    /**
     * A library action's `dynamic` field, built from the connected account: a choice field's options, or a
     * `fields` field's fields. Pass the values the form holds so far.
     * POST /integrations/connectors/:appId/actions/:action/options
     */
    export async function getConnectorActionOptions(appId: string, params: { collectionId: string; action: string; prop: string; values?: Record<string, unknown> }): Promise<LibraryFieldOptions> {
      checkArgs("integrations.admin.getConnectorActionOptions(appId, { collectionId, action, prop, values })", arguments, true)
      const { collectionId, action, prop, values = {} } = params
      return post<LibraryFieldOptions>(`${connectorsBase(collectionId)}/${enc(appId)}/actions/${enc(action)}/options`, { prop, values })
    }

    /**
     * Which of a library connector's actions admin-side AI agents may use without asking each time (at most 25).
     * PUT /integrations/connectors/:appId/agent-actions
     */
    export async function setConnectorAgentActions(appId: string, params: { collectionId: string; actions: string[] }): Promise<InstalledConnector> {
      checkArgs("integrations.admin.setConnectorAgentActions(appId, { collectionId, actions })", arguments, true)
      const { collectionId, actions } = params
      const out = await put<{ connector: InstalledConnector }>(`${connectorsBase(collectionId)}/${enc(appId)}/agent-actions`, { actions })
      return out.connector
    }

    /**
     * Run a connector step from the console: `testConnection` → ConnectorTestResult, `describeTarget` →
     * ConnectorTargetSchema, `sample` → ConnectorRecords, and dry runs of `shape` ({ records }) →
     * ConnectorShapeResult and `serialize` ({ documents }) → ConnectorSerializeResult.
     * The server adds the installation; pass `flowId` to layer that flow's settings.
     * POST /integrations/connectors/:appId/steps/:step
     */
    export async function runConnectorStep<T = unknown>(appId: string, params: { collectionId: string; step: ConnectorConsoleStep } & (Record<string, unknown> & { flowId?: string })
    ): Promise<T> {
      checkArgs("integrations.admin.runConnectorStep(appId, { collectionId, step, … })", arguments, true)
      const { collectionId, step, ...input } = params
      return post<T>(`${connectorsBase(collectionId)}/${enc(appId)}/steps/${enc(step)}`, input)
    }

    /**
     * Invoke a connector ACTION from the console (any visibility): redeem, enrol, adjust points, issue a
     * coupon… The connector's function runs with its own credentials and is told who asked.
     * POST /integrations/connectors/:appId/actions/:action { input }
     */
    export async function runConnectorAction<T = unknown>(appId: string, params: { collectionId: string; action: string } & Record<string, unknown>
    ): Promise<T> {
      checkArgs("integrations.admin.runConnectorAction(appId, { collectionId, action, … })", arguments, true)
      const { collectionId, action, ...input } = params
      return post<T>(`${connectorsBase(collectionId)}/${enc(appId)}/actions/${enc(action)}`, { input })
    }
  }
}
