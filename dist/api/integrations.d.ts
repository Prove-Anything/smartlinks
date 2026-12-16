import type { IntegrationFlow, CreateFlowInput, UpdateFlowInput, ListFlowsQuery, RunFlowInput, RunFlowResult, RunFlowSummary, RunFlowEnqueued, RecordTypeInfo, FlowRun, FlowRunItem, ListRunsQuery, ListRunItemsQuery, LoggingWindow, SetLoggingInput, InstalledConnector, SaveConnectorInstallationInput, ConnectorConsoleStep, FailedRecord, FlowDirection, ConnectorConnectSession, ConnectorOAuthApp, SaveConnectorOAuthAppInput, LibraryPiece, LibraryFieldOptions, FlowHealth, IntegrationHealth, ProductLineage } from "../types/integrations.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/** Flows that copy data between a collection and outside systems: define, run and watch them. */
export declare namespace integrations {
    /** Type guard: the run executed inline and returned a summary. */
    function isRunSummary(r: RunFlowResult): r is RunFlowSummary;
    /** Type guard: the run was enqueued (async). */
    function isRunEnqueued(r: RunFlowResult): r is RunFlowEnqueued;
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
    function listConnectorActions(params: {
        collectionId: string;
        appId: string;
    }): Promise<ListResult<{
        name: string;
        title: string;
        description?: string;
        visibility: 'public' | 'member' | 'admin';
        input?: Record<string, unknown>;
        output?: Record<string, unknown>;
    }>>;
    /**
     * PUBLIC (the Hub, a site): invoke a connector action — e.g. redeem a reward for the signed-in member.
     * 401 SIGN_IN_REQUIRED for a `member` action without a session; 403 for an admin-only one;
     * 400 with `missing[]` when a required input is absent.
     * POST /public/collection/:collectionId/connectors/:appId/actions/:action { input }
     */
    function callConnectorAction<T = unknown>(appId: string, params: {
        collectionId: string;
        action: string;
    } & Record<string, unknown>): Promise<T>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function listFlows(params: {
            collectionId: string;
        } & ListFlowsQuery): Promise<ListResult<IntegrationFlow>>;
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
        function listRecordTypes(params: {
            collectionId: string;
        }): Promise<ListResult<RecordTypeInfo>>;
        /** Create a flow. POST /integrations/flows */
        function createFlow(params: {
            collectionId: string;
        } & CreateFlowInput): Promise<IntegrationFlow>;
        /** Get one flow. GET /integrations/flows/:id */
        function getFlow(id: string, params: {
            collectionId: string;
        }): Promise<IntegrationFlow>;
        /** Update whitelisted fields. PUT /integrations/flows/:id */
        function updateFlow(id: string, params: {
            collectionId: string;
        } & UpdateFlowInput): Promise<IntegrationFlow>;
        /** Soft-delete a flow. DELETE /integrations/flows/:id */
        function removeFlow(id: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * Run a flow now. POST /integrations/flows/:id/run
         *   - inline (default): resolves and returns the run summary.
         *   - options.async: enqueue on the worker, returns { enqueued: true }.
         * Pass options.entityId to run for a single source entity.
         */
        function runFlow(id: string, params: {
            collectionId: string;
        } & (RunFlowInput & {
            async?: boolean;
        })): Promise<RunFlowResult>;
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
        function listRuns(params: {
            collectionId: string;
            flowId: string;
        } & ListRunsQuery): Promise<ListResult<FlowRun>>;
        /** Get one run's summary. GET /integrations/flows/:id/runs/:runId */
        function getRun(runId: string, params: {
            collectionId: string;
            flowId: string;
        }): Promise<FlowRun>;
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
        function listRunItems(params: {
            collectionId: string;
            flowId: string;
            runId: string;
        } & ListRunItemsQuery): Promise<ListResult<FlowRunItem>>;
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
        function listEntityRuns(params: {
            collectionId: string;
            entityId: string;
        } & ListOptions): Promise<ListResult<FlowRun>>;
        /** Is enhanced logging active for a connection? GET /integrations/logging/:connectionId */
        function getLogging(connectionId: string, params: {
            collectionId: string;
        }): Promise<{
            window: LoggingWindow | null;
        }>;
        /** Enable enhanced logging. POST /integrations/logging/:connectionId (omit ttlMinutes = until cancelled) */
        function setLogging(connectionId: string, params: {
            collectionId: string;
        } & SetLoggingInput): Promise<{
            window: LoggingWindow;
        }>;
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
        function listFailed(params: {
            collectionId: string;
            flowId: string;
        } & (ListOptions & {
            status?: 'failed' | 'dead';
        })): Promise<ListResult<FailedRecord> & {
            direction: FlowDirection;
        }>;
        /** Retry failed / dead records now (all of them when `ids` is omitted). POST /integrations/flows/:id/failed/retry */
        function retryFailed(flowId: string, params: {
            collectionId: string;
            ids?: string[];
        }): Promise<{
            retrying: number;
        }>;
        /**
         * Every flow at a glance: paused?, running?, last 24h, backlog. GET /integrations/health
         * The flows are in `items` (always whole: no `limit` or `cursor`), with `summary` beside them.
         */
        function getHealth(params: {
            collectionId: string;
        }): Promise<IntegrationHealth>;
        /** One flow's health. GET /integrations/flows/:id/health */
        function getFlowHealth(flowId: string, params: {
            collectionId: string;
        }): Promise<FlowHealth>;
        /**
         * Where a product's data came from (the provider record, when it was fetched and imported, by which
         * run, with the current mapping or an older one) and where it went (each outbound flow's last
         * delivery). `payload: true` includes the provider records as received.
         * GET /integrations/lineage/product/:productId
         */
        function getProductLineage(productId: string, params: {
            collectionId: string;
        } & {
            payload?: boolean;
        }): Promise<ProductLineage>;
        /** Resume a flow that paused itself (circuit open): held records go out now. POST /integrations/flows/:id/resume */
        function resumeFlow(flowId: string, params: {
            collectionId: string;
        }): Promise<{
            resumed: boolean;
        }>;
        /** Cancel enhanced logging now. DELETE /integrations/logging/:connectionId */
        function cancelLogging(connectionId: string, params: {
            collectionId: string;
        }): Promise<{
            canceled: boolean;
        }>;
        /**
         * The collection's installed connector apps. A fixed set: always all of them in one answer, so it
         * takes no `limit` or `cursor`. GET /integrations/connectors
         *
         * @example
         * ```typescript
         * const { items } = await integrations.admin.listConnectors({ collectionId: 'coll_123' })
         * ```
         */
        function listConnectors(params: {
            collectionId: string;
        }): Promise<ListResult<InstalledConnector>>;
        /** Save a connector's non-secret Connect-form values and/or settings. PUT /integrations/connectors/:appId/installation */
        function setConnectorInstallation(appId: string, params: {
            collectionId: string;
        } & SaveConnectorInstallationInput): Promise<{
            installation: {
                connection: Record<string, unknown>;
                settings: Record<string, unknown>;
            };
        }>;
        /**
         * Start connecting an account to a connector that signs in with OAuth (`connection.auth.method`
         * 'oauth2'). Returns a short-lived session for the provider's sign-in; `reconnect: true` signs in again
         * on the existing connection. POST /integrations/connectors/:appId/connect
         */
        function startConnectorConnect(appId: string, params: {
            collectionId: string;
        } & {
            reconnect?: boolean;
        }): Promise<ConnectorConnectSession>;
        /**
         * Finish connecting: pass the connection id the sign-in returned. The server checks it was made for
         * this collection and connector before keeping it. POST /integrations/connectors/:appId/connect/complete
         */
        function completeConnectorConnect(appId: string, params: {
            collectionId: string;
            connectionId: string;
        }): Promise<{
            installation: InstalledConnector['installation'];
        }>;
        /** Disconnect the account signed in to a connector. DELETE /integrations/connectors/:appId/connect */
        function disconnectConnector(appId: string, params: {
            collectionId: string;
        }): Promise<{
            installation: InstalledConnector['installation'];
        }>;
        /**
         * Save the business's own OAuth app for a connector's provider: the client id and secret it
         * registered with the provider (redirect = `oauthApp.redirectUrl` from `listConnectors`). Connecting
         * then signs in through it. The secret is sent to the sign-in service and never returned; leave it
         * out to keep the saved one. PUT /integrations/connectors/:appId/oauth-app
         */
        function setConnectorOAuthApp(appId: string, params: {
            collectionId: string;
        } & SaveConnectorOAuthAppInput): Promise<{
            installation: InstalledConnector['installation'];
            oauthApp: ConnectorOAuthApp;
        }>;
        /**
         * Remove the business's own OAuth app (and an account connected through it).
         * DELETE /integrations/connectors/:appId/oauth-app
         */
        function removeConnectorOAuthApp(appId: string, params: {
            collectionId: string;
        }): Promise<{
            installation: InstalledConnector['installation'];
            oauthApp: ConnectorOAuthApp;
        }>;
        /**
         * The integrations on offer, and which this collection has added (`added`). A fixed set: always whole, with
         * no `limit` or `cursor`. GET /integrations/connectors/library
         */
        function listLibrary(params: {
            collectionId: string;
        }): Promise<ListResult<LibraryPiece>>;
        /**
         * Add an integration from the library by its `slug` (adding one already added changes nothing). It becomes
         * the connector `lib.<slug>`. POST /integrations/connectors/library
         */
        function addLibraryConnector(params: {
            collectionId: string;
            slug: string;
        }): Promise<InstalledConnector>;
        /**
         * Remove an integration added from the library: disconnects its account and clears its saved keys.
         * DELETE /integrations/connectors/:appId
         */
        function removeLibraryConnector(appId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /** One connector in full: a library connector's actions carry their form `fields`. GET /integrations/connectors/:appId */
        function getConnector(appId: string, params: {
            collectionId: string;
        }): Promise<InstalledConnector>;
        /**
         * A library action's `dynamic` field, built from the connected account: a choice field's options, or a
         * `fields` field's fields. Pass the values the form holds so far.
         * POST /integrations/connectors/:appId/actions/:action/options
         */
        function getConnectorActionOptions(appId: string, params: {
            collectionId: string;
            action: string;
            prop: string;
            values?: Record<string, unknown>;
        }): Promise<LibraryFieldOptions>;
        /**
         * Which of a library connector's actions admin-side AI agents may use without asking each time (at most 25).
         * PUT /integrations/connectors/:appId/agent-actions
         */
        function setConnectorAgentActions(appId: string, params: {
            collectionId: string;
            actions: string[];
        }): Promise<InstalledConnector>;
        /**
         * Run a connector step from the console: `testConnection` → ConnectorTestResult, `describeTarget` →
         * ConnectorTargetSchema, `sample` → ConnectorRecords, and dry runs of `shape` ({ records }) →
         * ConnectorShapeResult and `serialize` ({ documents }) → ConnectorSerializeResult.
         * The server adds the installation; pass `flowId` to layer that flow's settings.
         * POST /integrations/connectors/:appId/steps/:step
         */
        function runConnectorStep<T = unknown>(appId: string, params: {
            collectionId: string;
            step: ConnectorConsoleStep;
        } & (Record<string, unknown> & {
            flowId?: string;
        })): Promise<T>;
        /**
         * Invoke a connector ACTION from the console (any visibility): redeem, enrol, adjust points, issue a
         * coupon… The connector's function runs with its own credentials and is told who asked.
         * POST /integrations/connectors/:appId/actions/:action { input }
         */
        function runConnectorAction<T = unknown>(appId: string, params: {
            collectionId: string;
            action: string;
        } & Record<string, unknown>): Promise<T>;
    }
}
