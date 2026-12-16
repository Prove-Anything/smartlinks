// src/api/integrations.ts
//
// Integration flow management + execution. Flows model input/output pipelines
// (inbound: fetch external -> write entity; outbound: read entity -> transform ->
// send). Credentials live in the secret store (see the `secrets` namespace); a flow
// only carries an opaque credentialRef in config.connection.auth.
//
// Endpoints: /admin/collection/:collectionId/integrations/flows
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
import { checkArgs } from "../args.js";
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
function enc(v) { return encodeURIComponent(v); }
/** Flows that copy data between a collection and outside systems: define, run and watch them. */
export var integrations;
(function (integrations) {
    const base = (collectionId) => `/admin/collection/${enc(collectionId)}/integrations/flows`;
    /** Type guard: the run executed inline and returned a summary. */
    function isRunSummary(r) {
        return r.status !== undefined;
    }
    integrations.isRunSummary = isRunSummary;
    /** Type guard: the run was enqueued (async). */
    function isRunEnqueued(r) {
        return r.enqueued === true;
    }
    integrations.isRunEnqueued = isRunEnqueued;
    // --- Connectors (docs/connectors.md) ------------------------------------
    // Connector apps installed on the collection: their declared contract, the installation's
    // non-secret settings, and which secrets are set. Secrets themselves go through
    // `secrets.admin.setValue(name, { collectionId, value, appId })` for the connector's appId.
    const connectorsBase = (collectionId) => `/admin/collection/${enc(collectionId)}/integrations/connectors`;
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
    async function listConnectorActions(params) {
        checkArgs("integrations.listConnectorActions({ collectionId, appId })", arguments, false);
        const { collectionId, appId } = params;
        return request(`/public/collection/${enc(collectionId)}/connectors/${enc(appId)}/actions`);
    }
    integrations.listConnectorActions = listConnectorActions;
    /**
     * PUBLIC (the Hub, a site): invoke a connector action — e.g. redeem a reward for the signed-in member.
     * 401 SIGN_IN_REQUIRED for a `member` action without a session; 403 for an admin-only one;
     * 400 with `missing[]` when a required input is absent.
     * POST /public/collection/:collectionId/connectors/:appId/actions/:action { input }
     */
    async function callConnectorAction(appId, params) {
        checkArgs("integrations.callConnectorAction(appId, { collectionId, action, … })", arguments, true);
        const { collectionId, action } = params, input = __rest(params, ["collectionId", "action"]);
        return post(`/public/collection/${enc(collectionId)}/connectors/${enc(appId)}/actions/${enc(action)}`, { input });
    }
    integrations.callConnectorAction = callConnectorAction;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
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
        async function listFlows(params) {
            checkArgs("integrations.admin.listFlows({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            return request(`${base(collectionId)}${listQuery(query)}`);
        }
        admin.listFlows = listFlows;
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
        async function listRecordTypes(params) {
            checkArgs("integrations.admin.listRecordTypes({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`/admin/collection/${enc(collectionId)}/integrations/record-types`);
        }
        admin.listRecordTypes = listRecordTypes;
        /** Create a flow. POST /integrations/flows */
        async function createFlow(params) {
            checkArgs("integrations.admin.createFlow({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(base(collectionId), input);
        }
        admin.createFlow = createFlow;
        /** Get one flow. GET /integrations/flows/:id */
        async function getFlow(id, params) {
            checkArgs("integrations.admin.getFlow(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${base(collectionId)}/${enc(id)}`);
        }
        admin.getFlow = getFlow;
        /** Update whitelisted fields. PUT /integrations/flows/:id */
        async function updateFlow(id, params) {
            checkArgs("integrations.admin.updateFlow(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return put(`${base(collectionId)}/${enc(id)}`, input);
        }
        admin.updateFlow = updateFlow;
        /** Soft-delete a flow. DELETE /integrations/flows/:id */
        async function removeFlow(id, params) {
            checkArgs("integrations.admin.removeFlow(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${base(collectionId)}/${enc(id)}`);
        }
        admin.removeFlow = removeFlow;
        /**
         * Run a flow now. POST /integrations/flows/:id/run
         *   - inline (default): resolves and returns the run summary.
         *   - options.async: enqueue on the worker, returns { enqueued: true }.
         * Pass options.entityId to run for a single source entity.
         */
        async function runFlow(id, params) {
            checkArgs("integrations.admin.runFlow(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            const { async: runAsync } = options, body = __rest(options, ["async"]);
            const qs = runAsync ? "?async=true" : "";
            return post(`${base(collectionId)}/${enc(id)}/run${qs}`, body);
        }
        admin.runFlow = runFlow;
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
        async function listRuns(params) {
            checkArgs("integrations.admin.listRuns({ collectionId, flowId, … })", arguments, false);
            const { collectionId, flowId } = params, query = __rest(params, ["collectionId", "flowId"]);
            return request(`${base(collectionId)}/${enc(flowId)}/runs${listQuery(query)}`);
        }
        admin.listRuns = listRuns;
        /** Get one run's summary. GET /integrations/flows/:id/runs/:runId */
        async function getRun(runId, params) {
            checkArgs("integrations.admin.getRun(runId, { collectionId, flowId })", arguments, true);
            const { collectionId, flowId } = params;
            return request(`${base(collectionId)}/${enc(flowId)}/runs/${enc(runId)}`);
        }
        admin.getRun = getRun;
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
        async function listRunItems(params) {
            checkArgs("integrations.admin.listRunItems({ collectionId, flowId, runId, … })", arguments, false);
            const { collectionId, flowId, runId } = params, query = __rest(params, ["collectionId", "flowId", "runId"]);
            return request(`${base(collectionId)}/${enc(flowId)}/runs/${enc(runId)}/items${listQuery(query)}`);
        }
        admin.listRunItems = listRunItems;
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
        async function listEntityRuns(params) {
            checkArgs("integrations.admin.listEntityRuns({ collectionId, entityId, … })", arguments, false);
            const { collectionId, entityId } = params, query = __rest(params, ["collectionId", "entityId"]);
            return request(`/admin/collection/${enc(collectionId)}/integrations/runs/entity/${enc(entityId)}${listQuery(query)}`);
        }
        admin.listEntityRuns = listEntityRuns;
        // --- Enhanced logging window (per connection) ---------------------------
        // Full request/response capture is off by default. Turn it on for a connection while
        // debugging; it applies to every flow on that connection and auto-expires (or runs until
        // cancelled). Bodies are redacted at capture and purged after 24h.
        /** Is enhanced logging active for a connection? GET /integrations/logging/:connectionId */
        async function getLogging(connectionId, params) {
            checkArgs("integrations.admin.getLogging(connectionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`);
        }
        admin.getLogging = getLogging;
        /** Enable enhanced logging. POST /integrations/logging/:connectionId (omit ttlMinutes = until cancelled) */
        async function setLogging(connectionId, params) {
            checkArgs("integrations.admin.setLogging(connectionId, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`, input);
        }
        admin.setLogging = setLogging;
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
        async function listFailed(params) {
            checkArgs("integrations.admin.listFailed({ collectionId, flowId, … })", arguments, false);
            const { collectionId, flowId } = params, query = __rest(params, ["collectionId", "flowId"]);
            return request(`${base(collectionId)}/${enc(flowId)}/failed${listQuery(query)}`);
        }
        admin.listFailed = listFailed;
        /** Retry failed / dead records now (all of them when `ids` is omitted). POST /integrations/flows/:id/failed/retry */
        async function retryFailed(flowId, params) {
            checkArgs("integrations.admin.retryFailed(flowId, { collectionId, ids })", arguments, true);
            const { collectionId, ids } = params;
            return post(`${base(collectionId)}/${enc(flowId)}/failed/retry`, ids ? { ids } : {});
        }
        admin.retryFailed = retryFailed;
        // --- Health + lineage ---------------------------------------------------------
        /**
         * Every flow at a glance: paused?, running?, last 24h, backlog. GET /integrations/health
         * The flows are in `items` (always whole: no `limit` or `cursor`), with `summary` beside them.
         */
        async function getHealth(params) {
            checkArgs("integrations.admin.getHealth({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`/admin/collection/${enc(collectionId)}/integrations/health`);
        }
        admin.getHealth = getHealth;
        /** One flow's health. GET /integrations/flows/:id/health */
        async function getFlowHealth(flowId, params) {
            checkArgs("integrations.admin.getFlowHealth(flowId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${base(collectionId)}/${enc(flowId)}/health`);
        }
        admin.getFlowHealth = getFlowHealth;
        /**
         * Where a product's data came from (the provider record, when it was fetched and imported, by which
         * run, with the current mapping or an older one) and where it went (each outbound flow's last
         * delivery). `payload: true` includes the provider records as received.
         * GET /integrations/lineage/product/:productId
         */
        async function getProductLineage(productId, params) {
            checkArgs("integrations.admin.getProductLineage(productId, { collectionId, … })", arguments, true);
            const { collectionId } = params, opts = __rest(params, ["collectionId"]);
            return request(`/admin/collection/${enc(collectionId)}/integrations/lineage/product/${enc(productId)}${opts.payload ? '?payload=1' : ''}`);
        }
        admin.getProductLineage = getProductLineage;
        /** Resume a flow that paused itself (circuit open): held records go out now. POST /integrations/flows/:id/resume */
        async function resumeFlow(flowId, params) {
            checkArgs("integrations.admin.resumeFlow(flowId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return post(`${base(collectionId)}/${enc(flowId)}/resume`, {});
        }
        admin.resumeFlow = resumeFlow;
        /** Cancel enhanced logging now. DELETE /integrations/logging/:connectionId */
        async function cancelLogging(connectionId, params) {
            checkArgs("integrations.admin.cancelLogging(connectionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`/admin/collection/${enc(collectionId)}/integrations/logging/${enc(connectionId)}`);
        }
        admin.cancelLogging = cancelLogging;
        /**
         * The collection's installed connector apps. A fixed set: always all of them in one answer, so it
         * takes no `limit` or `cursor`. GET /integrations/connectors
         *
         * @example
         * ```typescript
         * const { items } = await integrations.admin.listConnectors({ collectionId: 'coll_123' })
         * ```
         */
        async function listConnectors(params) {
            checkArgs("integrations.admin.listConnectors({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(connectorsBase(collectionId));
        }
        admin.listConnectors = listConnectors;
        /** Save a connector's non-secret Connect-form values and/or settings. PUT /integrations/connectors/:appId/installation */
        async function setConnectorInstallation(appId, params) {
            checkArgs("integrations.admin.setConnectorInstallation(appId, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return put(`${connectorsBase(collectionId)}/${enc(appId)}/installation`, input);
        }
        admin.setConnectorInstallation = setConnectorInstallation;
        /**
         * Start connecting an account to a connector that signs in with OAuth (`connection.auth.method`
         * 'oauth2'). Returns a short-lived session for the provider's sign-in; `reconnect: true` signs in again
         * on the existing connection. POST /integrations/connectors/:appId/connect
         */
        async function startConnectorConnect(appId, params) {
            checkArgs("integrations.admin.startConnectorConnect(appId, { collectionId, … })", arguments, true);
            const { collectionId } = params, opts = __rest(params, ["collectionId"]);
            return post(`${connectorsBase(collectionId)}/${enc(appId)}/connect`, opts);
        }
        admin.startConnectorConnect = startConnectorConnect;
        /**
         * Finish connecting: pass the connection id the sign-in returned. The server checks it was made for
         * this collection and connector before keeping it. POST /integrations/connectors/:appId/connect/complete
         */
        async function completeConnectorConnect(appId, params) {
            checkArgs("integrations.admin.completeConnectorConnect(appId, { collectionId, connectionId })", arguments, true);
            const { collectionId, connectionId } = params;
            return post(`${connectorsBase(collectionId)}/${enc(appId)}/connect/complete`, { connectionId });
        }
        admin.completeConnectorConnect = completeConnectorConnect;
        /** Disconnect the account signed in to a connector. DELETE /integrations/connectors/:appId/connect */
        async function disconnectConnector(appId, params) {
            checkArgs("integrations.admin.disconnectConnector(appId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${connectorsBase(collectionId)}/${enc(appId)}/connect`);
        }
        admin.disconnectConnector = disconnectConnector;
        /**
         * Save the business's own OAuth app for a connector's provider: the client id and secret it
         * registered with the provider (redirect = `oauthApp.redirectUrl` from `listConnectors`). Connecting
         * then signs in through it. The secret is sent to the sign-in service and never returned; leave it
         * out to keep the saved one. PUT /integrations/connectors/:appId/oauth-app
         */
        async function setConnectorOAuthApp(appId, params) {
            checkArgs("integrations.admin.setConnectorOAuthApp(appId, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return put(`${connectorsBase(collectionId)}/${enc(appId)}/oauth-app`, input);
        }
        admin.setConnectorOAuthApp = setConnectorOAuthApp;
        /**
         * Remove the business's own OAuth app (and an account connected through it).
         * DELETE /integrations/connectors/:appId/oauth-app
         */
        async function removeConnectorOAuthApp(appId, params) {
            checkArgs("integrations.admin.removeConnectorOAuthApp(appId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${connectorsBase(collectionId)}/${enc(appId)}/oauth-app`);
        }
        admin.removeConnectorOAuthApp = removeConnectorOAuthApp;
        // --- The integration library (docs/connectors.md, "The integration library") --------------------
        // Ready-made integrations a business adds instead of installing an app: HubSpot, Slack, Xero, Google
        // Sheets… Once added (connector id `lib.<slug>`), one lists, signs in (connect / own OAuth app, or its
        // key as a secret under that id) and runs actions exactly like any connector.
        /**
         * The integrations on offer, and which this collection has added (`added`). A fixed set: always whole, with
         * no `limit` or `cursor`. GET /integrations/connectors/library
         */
        async function listLibrary(params) {
            checkArgs("integrations.admin.listLibrary({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${connectorsBase(collectionId)}/library`);
        }
        admin.listLibrary = listLibrary;
        /**
         * Add an integration from the library by its `slug` (adding one already added changes nothing). It becomes
         * the connector `lib.<slug>`. POST /integrations/connectors/library
         */
        async function addLibraryConnector(params) {
            checkArgs("integrations.admin.addLibraryConnector({ collectionId, slug })", arguments, false);
            const { collectionId, slug } = params;
            const out = await post(`${connectorsBase(collectionId)}/library`, { slug });
            return out.connector;
        }
        admin.addLibraryConnector = addLibraryConnector;
        /**
         * Remove an integration added from the library: disconnects its account and clears its saved keys.
         * DELETE /integrations/connectors/:appId
         */
        async function removeLibraryConnector(appId, params) {
            checkArgs("integrations.admin.removeLibraryConnector(appId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${connectorsBase(collectionId)}/${enc(appId)}`);
        }
        admin.removeLibraryConnector = removeLibraryConnector;
        /** One connector in full: a library connector's actions carry their form `fields`. GET /integrations/connectors/:appId */
        async function getConnector(appId, params) {
            checkArgs("integrations.admin.getConnector(appId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const out = await request(`${connectorsBase(collectionId)}/${enc(appId)}`);
            return out.connector;
        }
        admin.getConnector = getConnector;
        /**
         * A library action's `dynamic` field, built from the connected account: a choice field's options, or a
         * `fields` field's fields. Pass the values the form holds so far.
         * POST /integrations/connectors/:appId/actions/:action/options
         */
        async function getConnectorActionOptions(appId, params) {
            checkArgs("integrations.admin.getConnectorActionOptions(appId, { collectionId, action, prop, values })", arguments, true);
            const { collectionId, action, prop, values = {} } = params;
            return post(`${connectorsBase(collectionId)}/${enc(appId)}/actions/${enc(action)}/options`, { prop, values });
        }
        admin.getConnectorActionOptions = getConnectorActionOptions;
        /**
         * Which of a library connector's actions admin-side AI agents may use without asking each time (at most 25).
         * PUT /integrations/connectors/:appId/agent-actions
         */
        async function setConnectorAgentActions(appId, params) {
            checkArgs("integrations.admin.setConnectorAgentActions(appId, { collectionId, actions })", arguments, true);
            const { collectionId, actions } = params;
            const out = await put(`${connectorsBase(collectionId)}/${enc(appId)}/agent-actions`, { actions });
            return out.connector;
        }
        admin.setConnectorAgentActions = setConnectorAgentActions;
        /**
         * Run a connector step from the console: `testConnection` → ConnectorTestResult, `describeTarget` →
         * ConnectorTargetSchema, `sample` → ConnectorRecords, and dry runs of `shape` ({ records }) →
         * ConnectorShapeResult and `serialize` ({ documents }) → ConnectorSerializeResult.
         * The server adds the installation; pass `flowId` to layer that flow's settings.
         * POST /integrations/connectors/:appId/steps/:step
         */
        async function runConnectorStep(appId, params) {
            checkArgs("integrations.admin.runConnectorStep(appId, { collectionId, step, … })", arguments, true);
            const { collectionId, step } = params, input = __rest(params, ["collectionId", "step"]);
            return post(`${connectorsBase(collectionId)}/${enc(appId)}/steps/${enc(step)}`, input);
        }
        admin.runConnectorStep = runConnectorStep;
        /**
         * Invoke a connector ACTION from the console (any visibility): redeem, enrol, adjust points, issue a
         * coupon… The connector's function runs with its own credentials and is told who asked.
         * POST /integrations/connectors/:appId/actions/:action { input }
         */
        async function runConnectorAction(appId, params) {
            checkArgs("integrations.admin.runConnectorAction(appId, { collectionId, action, … })", arguments, true);
            const { collectionId, action } = params, input = __rest(params, ["collectionId", "action"]);
            return post(`${connectorsBase(collectionId)}/${enc(appId)}/actions/${enc(action)}`, { input });
        }
        admin.runConnectorAction = runConnectorAction;
    })(admin = integrations.admin || (integrations.admin = {}));
})(integrations || (integrations = {}));
