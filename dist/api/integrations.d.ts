import type { IntegrationFlow, CreateFlowInput, UpdateFlowInput, ListFlowsQuery, FlowList, RunFlowInput, RunFlowResult, RunFlowSummary, RunFlowEnqueued, RecordTypesResponse, FlowRun, ListRunsQuery, RunList, ListRunItemsQuery, RunItemList, LoggingWindow, SetLoggingInput, InstalledConnector, SaveConnectorInstallationInput, ConnectorConsoleStep, ConnectorConnectSession, ConnectorOAuthApp, SaveConnectorOAuthAppInput, LibraryPiece, LibraryFieldOptions, FailedRecordList, FlowHealth, IntegrationHealth, ProductLineage } from "../types/integrations.js";
export declare namespace integrations {
    /** List flows in a collection. GET /integrations/flows */
    function listFlows(collectionId: string, query?: ListFlowsQuery): Promise<FlowList>;
    /**
     * Discover the app-record types present in a collection + which app owns each
     * (introspected), for picking a sub-record source/trigger.
     * GET /integrations/record-types
     */
    function listRecordTypes(collectionId: string): Promise<RecordTypesResponse>;
    /** Create a flow. POST /integrations/flows */
    function createFlow(collectionId: string, input: CreateFlowInput): Promise<IntegrationFlow>;
    /** Get one flow. GET /integrations/flows/:id */
    function getFlow(collectionId: string, id: string): Promise<IntegrationFlow>;
    /** Update whitelisted fields. PUT /integrations/flows/:id */
    function updateFlow(collectionId: string, id: string, input: UpdateFlowInput): Promise<IntegrationFlow>;
    /** Soft-delete a flow. DELETE /integrations/flows/:id */
    function deleteFlow(collectionId: string, id: string): Promise<{
        deleted: boolean;
    }>;
    /**
     * Run a flow now. POST /integrations/flows/:id/run
     *   - inline (default): resolves and returns the run summary.
     *   - options.async: enqueue on the worker, returns { enqueued: true }.
     * Pass options.entityId to run for a single source entity.
     */
    function runFlow(collectionId: string, id: string, options?: RunFlowInput & {
        async?: boolean;
    }): Promise<RunFlowResult>;
    /** Type guard: the run executed inline and returned a summary. */
    function isRunSummary(r: RunFlowResult): r is RunFlowSummary;
    /** Type guard: the run was enqueued (async). */
    function isRunEnqueued(r: RunFlowResult): r is RunFlowEnqueued;
    /** List a flow's runs, newest first. GET /integrations/flows/:id/runs */
    function listRuns(collectionId: string, flowId: string, query?: ListRunsQuery): Promise<RunList>;
    /** Get one run's summary. GET /integrations/flows/:id/runs/:runId */
    function getRun(collectionId: string, flowId: string, runId: string): Promise<FlowRun>;
    /**
     * List a run's per-record items. GET /integrations/flows/:id/runs/:runId/items
     * `request`/`response` are populated only for items captured while enhanced logging
     * was active (and before the 24h body purge).
     */
    function listRunItems(collectionId: string, flowId: string, runId: string, query?: ListRunItemsQuery): Promise<RunItemList>;
    /** Every run touching an entity (e.g. a product), across flows. GET /integrations/runs/entity/:entityId */
    function listEntityRuns(collectionId: string, entityId: string, query?: {
        limit?: number;
    }): Promise<RunList>;
    /** Is enhanced logging active for a connection? GET /integrations/logging/:connectionId */
    function getLogging(collectionId: string, connectionId: string): Promise<{
        window: LoggingWindow | null;
    }>;
    /** Enable enhanced logging. POST /integrations/logging/:connectionId (omit ttlMinutes = until cancelled) */
    function setLogging(collectionId: string, connectionId: string, input?: SetLoggingInput): Promise<{
        window: LoggingWindow;
    }>;
    /** A flow's failed / dead records. GET /integrations/flows/:id/failed */
    function listFailed(collectionId: string, flowId: string, query?: {
        status?: 'failed' | 'dead';
        limit?: number;
        cursor?: string;
    }): Promise<FailedRecordList>;
    /** Retry failed / dead records now (all of them when `ids` is omitted). POST /integrations/flows/:id/failed/retry */
    function retryFailed(collectionId: string, flowId: string, ids?: string[]): Promise<{
        retrying: number;
    }>;
    /** Every flow at a glance: paused?, running?, last 24h, backlog. GET /integrations/health */
    function getHealth(collectionId: string): Promise<IntegrationHealth>;
    /** One flow's health. GET /integrations/flows/:id/health */
    function getFlowHealth(collectionId: string, flowId: string): Promise<FlowHealth>;
    /**
     * Where a product's data came from (the provider record, when it was fetched and imported, by which
     * run, with the current mapping or an older one) and where it went (each outbound flow's last
     * delivery). `payload: true` includes the provider records as received.
     * GET /integrations/lineage/product/:productId
     */
    function getProductLineage(collectionId: string, productId: string, opts?: {
        payload?: boolean;
    }): Promise<ProductLineage>;
    /** Resume a flow that paused itself (circuit open): held records go out now. POST /integrations/flows/:id/resume */
    function resumeFlow(collectionId: string, flowId: string): Promise<{
        resumed: boolean;
    }>;
    /** Cancel enhanced logging now. DELETE /integrations/logging/:connectionId */
    function cancelLogging(collectionId: string, connectionId: string): Promise<{
        canceled: boolean;
    }>;
    /** The collection's installed connector apps. GET /integrations/connectors */
    function listConnectors(collectionId: string): Promise<{
        connectors: InstalledConnector[];
    }>;
    /** Save a connector's non-secret Connect-form values and/or settings. PUT /integrations/connectors/:appId/installation */
    function saveConnectorInstallation(collectionId: string, appId: string, input: SaveConnectorInstallationInput): Promise<{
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
    function startConnectorConnect(collectionId: string, appId: string, opts?: {
        reconnect?: boolean;
    }): Promise<ConnectorConnectSession>;
    /**
     * Finish connecting: pass the connection id the sign-in returned. The server checks it was made for
     * this collection and connector before keeping it. POST /integrations/connectors/:appId/connect/complete
     */
    function completeConnectorConnect(collectionId: string, appId: string, connectionId: string): Promise<{
        installation: InstalledConnector['installation'];
    }>;
    /** Disconnect the account signed in to a connector. DELETE /integrations/connectors/:appId/connect */
    function disconnectConnector(collectionId: string, appId: string): Promise<{
        installation: InstalledConnector['installation'];
    }>;
    /**
     * Save the business's own OAuth app for a connector's provider: the client id and secret it
     * registered with the provider (redirect = `oauthApp.redirectUrl` from `listConnectors`). Connecting
     * then signs in through it. The secret is sent to the sign-in service and never returned; leave it
     * out to keep the saved one. PUT /integrations/connectors/:appId/oauth-app
     */
    function saveConnectorOAuthApp(collectionId: string, appId: string, input: SaveConnectorOAuthAppInput): Promise<{
        installation: InstalledConnector['installation'];
        oauthApp: ConnectorOAuthApp;
    }>;
    /**
     * Remove the business's own OAuth app (and an account connected through it).
     * DELETE /integrations/connectors/:appId/oauth-app
     */
    function removeConnectorOAuthApp(collectionId: string, appId: string): Promise<{
        installation: InstalledConnector['installation'];
        oauthApp: ConnectorOAuthApp;
    }>;
    /** The integrations on offer, and which this collection has added. GET /integrations/connectors/library */
    function listLibrary(collectionId: string): Promise<{
        pieces: LibraryPiece[];
    }>;
    /** Add an integration from the library (idempotent). POST /integrations/connectors/library { slug } */
    function addLibraryConnector(collectionId: string, slug: string): Promise<{
        connector: InstalledConnector;
    }>;
    /**
     * Remove an integration added from the library: disconnects its account and clears its saved keys.
     * DELETE /integrations/connectors/:appId
     */
    function removeLibraryConnector(collectionId: string, appId: string): Promise<{
        id: string;
        deleted: true;
    }>;
    /** One connector in full: a library connector's actions carry their form `fields`. GET /integrations/connectors/:appId */
    function getConnector(collectionId: string, appId: string): Promise<{
        connector: InstalledConnector;
    }>;
    /**
     * A library action's `dynamic` field, built from the connected account: a choice field's options, or
     * a `fields` field's fields. Pass the values the form holds so far.
     * POST /integrations/connectors/:appId/actions/:action/options { prop, values }
     */
    function connectorActionOptions(collectionId: string, appId: string, action: string, prop: string, values?: Record<string, unknown>): Promise<LibraryFieldOptions>;
    /**
     * Which of a library connector's actions admin-side AI agents may use without asking each time (at
     * most 25). PUT /integrations/connectors/:appId/agent-actions { actions }
     */
    function setConnectorAgentActions(collectionId: string, appId: string, actions: string[]): Promise<{
        connector: InstalledConnector;
    }>;
    /**
     * Run a connector step from the console: `testConnection` → ConnectorTestResult, `describeTarget` →
     * ConnectorTargetSchema, `sample` → ConnectorRecords, and dry runs of `shape` ({ records }) →
     * ConnectorShapeResult and `serialize` ({ documents }) → ConnectorSerializeResult.
     * The server adds the installation; pass `flowId` to layer that flow's settings.
     * POST /integrations/connectors/:appId/steps/:step
     */
    function runConnectorStep<T = unknown>(collectionId: string, appId: string, step: ConnectorConsoleStep, input?: Record<string, unknown> & {
        flowId?: string;
    }): Promise<T>;
    /**
     * Invoke a connector ACTION from the console (any visibility): redeem, enrol, adjust points, issue a
     * coupon… The connector's function runs with its own credentials and is told who asked.
     * POST /integrations/connectors/:appId/actions/:action { input }
     */
    function runConnectorAction<T = unknown>(collectionId: string, appId: string, action: string, input?: Record<string, unknown>): Promise<T>;
    /**
     * PUBLIC (the Hub, a site): the connector actions the caller may invoke — those declared `public`,
     * plus `member` ones when signed in.
     * GET /public/collection/:collectionId/connectors/:appId/actions
     */
    function listConnectorActions(collectionId: string, appId: string): Promise<{
        actions: Array<{
            name: string;
            title: string;
            description?: string;
            visibility: 'public' | 'member' | 'admin';
            input?: Record<string, unknown>;
            output?: Record<string, unknown>;
        }>;
    }>;
    /**
     * PUBLIC (the Hub, a site): invoke a connector action — e.g. redeem a reward for the signed-in member.
     * 401 SIGN_IN_REQUIRED for a `member` action without a session; 403 for an admin-only one;
     * 400 with `missing[]` when a required input is absent.
     * POST /public/collection/:collectionId/connectors/:appId/actions/:action { input }
     */
    function callConnectorAction<T = unknown>(collectionId: string, appId: string, action: string, input?: Record<string, unknown>): Promise<T>;
}
