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
// src/api/ai.ts
// AI endpoints: public and admin helpers
import { checkArgs } from "../args.js";
import { post, request, del, requestStream } from "../http.js";
import { guide as guideApi, content as contentApi, startLive } from "./aiGuide.js";
import { listQuery } from "../list.js";
import { pickAdmin } from "../adminIf.js";
function encodeQueryParams(params) {
    if (!params)
        return '';
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value)
            query.append(key, value);
    });
    const search = query.toString();
    return search ? `?${search}` : '';
}
var aiInternal;
(function (aiInternal) {
    // ============================================================================
    // Chat APIs
    // ============================================================================
    let chat;
    (function (chat) {
        let responses;
        (function (responses) {
            /**
             * Create a Responses API request (streaming or non-streaming)
             * @param params - `collectionId` and the Responses API request, in one object
             * @returns Responses API result or async iterable for streaming events
             */
            async function create(params) {
                var _a;
                checkArgs("ai.chat.responses.admin.create({ collectionId, … })", arguments, false);
                const { collectionId } = params, request = __rest(params, ["collectionId"]);
                const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/v1/responses`;
                if (((_a = request.multi_agent) === null || _a === void 0 ? void 0 : _a.enabled) && request.stream) {
                    throw new Error('Streaming is not supported when multi_agent.enabled is true');
                }
                if (request.stream) {
                    return requestStream(path, { method: 'POST', body: request });
                }
                return post(path, request);
            }
            responses.create = create;
        })(responses = chat.responses || (chat.responses = {}));
        let completions;
        (function (completions) {
            /**
             * Create a chat completion (streaming or non-streaming)
             * @param params - `collectionId` and the chat completion request, in one object
             * @returns Chat completion response or async iterable for streaming
             */
            async function create(params) {
                checkArgs("ai.chat.completions.admin.create({ collectionId, … })", arguments, false);
                const { collectionId } = params, request = __rest(params, ["collectionId"]);
                const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/v1/chat/completions`;
                if (request.stream) {
                    return requestStream(path, { method: 'POST', body: request });
                }
                return post(path, request);
            }
            completions.create = create;
        })(completions = chat.completions || (chat.completions = {}));
    })(chat = aiInternal.chat || (aiInternal.chat = {}));
    // ============================================================================
    // Agent API (server-side tool-registry loop)
    // ============================================================================
    let agent;
    (function (agent) {
        /**
         * Run the server-side AI agent loop once: assembles the tool set, runs the
         * model, executes tool calls, and returns the final text + the tool trace.
         * POST /admin/collection/:collectionId/ai/agent/run
         */
        async function run(params) {
            checkArgs("ai.agent.admin.run({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/agent/run`;
            return post(path, body);
        }
        agent.run = run;
        /**
         * List the tools the agent can use (optionally scoped by capability / name). Returns
         * `{ items, nextCursor }`: the tools are in `items`. The list is not paged, so `nextCursor` is
         * always `null`.
         * GET /admin/collection/:collectionId/ai/agent/tools
         *
         * @example
         * ```typescript
         * const { items: tools } = await ai.agent.admin.listTools({ collectionId: 'coll_123', allowCapabilities: 'read' })
         * ```
         */
        async function listTools(params) {
            checkArgs("ai.agent.admin.listTools({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            const search = new URLSearchParams();
            for (const [k, v] of Object.entries(query)) {
                if (v)
                    search.set(k, String(v));
            }
            const qs = search.toString();
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/agent/tools${qs ? `?${qs}` : ''}`;
            return request(path);
        }
        agent.listTools = listTools;
    })(agent = aiInternal.agent || (aiInternal.agent = {}));
    // ============================================================================
    // Tools (direct, deterministic single-tool invocation — no model loop)
    // ============================================================================
    let tools;
    (function (tools) {
        async function run(name, params) {
            checkArgs("ai.tools.admin.run(name, { collectionId, args })", arguments, true);
            const { collectionId, args = {} } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/tools/${encodeURIComponent(name)}/run`;
            return post(path, args);
        }
        tools.run = run;
    })(tools = aiInternal.tools || (aiInternal.tools = {}));
    // ============================================================================
    // Skills + Catalog (app-facing discovery)
    // ============================================================================
    let skills;
    (function (skills) {
        /**
         * List the skills apps can invoke (name, description, input/output schema). Returns
         * `{ items, nextCursor }`: the skills are in `items`. The list is not paged, so `nextCursor` is
         * always `null`.
         *
         * @example
         * ```typescript
         * const { items: skills } = await ai.skills.admin.list({ collectionId: 'coll_123' })
         * ```
         */
        async function list(params) {
            checkArgs("ai.skills.admin.list({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/ai/skills`);
        }
        skills.list = list;
        /**
         * Invoke a skill by name with structured input — the app-facing verb; no
         * prompt-shaping. POST /admin/collection/:collectionId/ai/skills/:name/run
         */
        async function run(name, params) {
            checkArgs("ai.skills.admin.run(name, { collectionId, input })", arguments, true);
            const { collectionId, input = {} } = params;
            return post(`/admin/collection/${encodeURIComponent(collectionId)}/ai/skills/${encodeURIComponent(name)}/run`, input);
        }
        skills.run = run;
    })(skills = aiInternal.skills || (aiInternal.skills = {}));
    /** The full self-describing catalog (tools + skills). GET /ai/catalog */
    async function catalog(params) {
        checkArgs("ai.admin.catalog({ collectionId })", arguments, false);
        const { collectionId } = params;
        return request(`/admin/collection/${encodeURIComponent(collectionId)}/ai/catalog`);
    }
    aiInternal.catalog = catalog;
    // ============================================================================
    // Models API
    // ============================================================================
    let models;
    (function (models) {
        /**
         * List available AI models
         */
        async function list(named) {
            checkArgs("ai.models.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/models${encodeQueryParams({
                provider: params === null || params === void 0 ? void 0 : params.provider,
                capability: params === null || params === void 0 ? void 0 : params.capability,
            })}`;
            return request(path);
        }
        models.list = list;
        /**
         * Get specific model information
         */
        async function get(modelId, params) {
            checkArgs("ai.models.admin.get(modelId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/models/${encodeURIComponent(modelId)}`;
            return request(path);
        }
        models.get = get;
    })(models = aiInternal.models || (aiInternal.models = {}));
    // ============================================================================
    // Sessions API
    // ============================================================================
    let sessions;
    (function (sessions) {
        /**
         * Get session statistics
         */
        async function stats(params) {
            checkArgs("ai.sessions.admin.stats({ collectionId })", arguments, false);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/stats`;
            return request(path);
        }
        sessions.stats = stats;
        /**
         * Persisted AI assistant sessions (admin scope) — durable conversation history for
         * admin/host assistants. Create one, then either append your turns explicitly, OR pass
         * its `id` as `session_id` to `ai.chat.responses.admin.create` and the server threads prior
         * turns into the input and persists the new turn automatically (works with `server_tools`).
         */
        async function create(params) {
            checkArgs("ai.sessions.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions`;
            return post(path, body);
        }
        sessions.create = create;
        /** List sessions, most-recently-active first (optionally filtered by app): 50 a page, at most 200. */
        async function list(named) {
            checkArgs("ai.sessions.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions${listQuery({ appId: params.appId, limit: params.limit, cursor: params.cursor })}`;
            return request(path);
        }
        sessions.list = list;
        /** Get one session, including its full transcript. */
        async function get(id, params) {
            checkArgs("ai.sessions.admin.get(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`;
            return request(path);
        }
        sessions.get = get;
        /** Append Responses items (input/output/tool) to a session — the manual-persistence path. */
        async function append(id, params) {
            checkArgs("ai.sessions.admin.append(id, { collectionId, items, … })", arguments, true);
            const { collectionId, items } = params, opts = __rest(params, ["collectionId", "items"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}/append`;
            return post(path, { items, usage: opts === null || opts === void 0 ? void 0 : opts.usage });
        }
        sessions.append = append;
        /** Archive (soft-delete) a session. */
        async function remove(id, params) {
            checkArgs("ai.sessions.admin.remove(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`;
            return del(path);
        }
        sessions.remove = remove;
    })(sessions = aiInternal.sessions || (aiInternal.sessions = {}));
    /**
     * AI usage for a collection (daily totals), grouped by any of model/appId/feature/mode/surface/provider/day
     * over an optional date window (YYYY-MM-DD). Usage only — requests, tokens, images; no cost figures.
     */
    async function usage(collectionId, params) {
        const groupBy = Array.isArray(params === null || params === void 0 ? void 0 : params.groupBy) ? params.groupBy.join(',') : params === null || params === void 0 ? void 0 : params.groupBy;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/usage${encodeQueryParams({
            groupBy,
            from: params === null || params === void 0 ? void 0 : params.from,
            to: params === null || params === void 0 ? void 0 : params.to,
        })}`;
        return request(path);
    }
    aiInternal.usage = usage;
    // ============================================================================
    // Rate Limiting API
    // ============================================================================
    let rateLimit;
    (function (rateLimit) {
        /**
         * Reset rate limit for a user
         */
        async function reset(params) {
            checkArgs("ai.rateLimit.admin.reset({ collectionId, userId })", arguments, false);
            const { collectionId, userId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/rate-limit/${encodeURIComponent(userId)}/reset`;
            return post(path, {});
        }
        rateLimit.reset = reset;
    })(rateLimit = aiInternal.rateLimit || (aiInternal.rateLimit = {}));
    // ============================================================================
    // Podcast API
    // ============================================================================
    let podcast;
    (function (podcast) {
        /**
         * Generate a NotebookLM-style conversational podcast from product documents
         */
        async function generate(params) {
            checkArgs("ai.podcasts.admin.generate({ collectionId, … })", arguments, false);
            const { collectionId } = params, request = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/generatePodcast`;
            return post(path, request);
        }
        podcast.generate = generate;
        /**
         * Get podcast generation status
         */
        async function getStatus(podcastId, params) {
            checkArgs("ai.podcasts.admin.getStatus(podcastId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/podcast/${encodeURIComponent(podcastId)}`;
            return request(path);
        }
        podcast.getStatus = getStatus;
    })(podcast = aiInternal.podcast || (aiInternal.podcast = {}));
    // ============================================================================
    // TTS API
    // ============================================================================
    let tts;
    (function (tts) {
        /**
         * Generate text-to-speech audio
         */
        async function generate(params) {
            checkArgs("ai.tts.admin.generate({ collectionId, … })", arguments, false);
            const { collectionId } = params, request = __rest(params, ["collectionId"]);
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/tts`;
            // Note: This would need special handling for binary response
            return post(path, request);
        }
        tts.generate = generate;
    })(tts = aiInternal.tts || (aiInternal.tts = {}));
    // ============================================================================
    // Public API (no authentication required)
    // ============================================================================
    let publicClient;
    (function (publicClient) {
        /**
         * Public agent loop — run the orchestration-neutral tool loop on the consumer surface. Exposes an
         * app's PUBLIC server functions (`agent.tool:true`, `visibility:'public'`) to a consumer assistant;
         * built-in tools are opt-in by explicit `server_tools[]` allowlist only. The caller runs as the
         * signed-in consumer ('owner', send the authKit bearer) or anonymous ('public').
         * POST /public/collection/:collectionId/ai/agent/run
         */
        async function agentRun(params) {
            checkArgs("ai.agent.run({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/agent/run`;
            return post(path, body);
        }
        publicClient.agentRun = agentRun;
        /**
         * Get session history
         */
        async function getSession(sessionId, params) {
            checkArgs("ai.getSession(sessionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/session/${encodeURIComponent(sessionId)}`;
            return request(path);
        }
        publicClient.getSession = getSession;
        /**
         * Clear session history
         */
        async function clearSession(sessionId, params) {
            checkArgs("ai.clearSession(sessionId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/session/${encodeURIComponent(sessionId)}`;
            return del(path);
        }
        publicClient.clearSession = clearSession;
        /**
         * Persisted consumer AI sessions (durable — the replacement for getSession/clearSession above).
         * `scope: 'owner'` keys the history to the signed-in consumer (send the authKit bearer, and
         * only that consumer can read/append/clear it); `scope: 'public'` (default) is an anonymous
         * session where possession of the id is the capability.
         */
        let sessions;
        (function (sessions) {
            /** Start an assistant session for a visitor (public). */
            async function create(params) {
                checkArgs("ai.sessions.create({ collectionId, … })", arguments, false);
                const { collectionId } = params, body = __rest(params, ["collectionId"]);
                const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions`;
                return post(path, body);
            }
            sessions.create = create;
            /** List the signed-in consumer's own ('owner') sessions (50 a page, at most 200) — requires an authKit bearer. */
            async function list(named) {
                checkArgs("ai.sessions.list({ collectionId, … })", arguments, false);
                const { collectionId } = named, params = __rest(named, ["collectionId"]);
                const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions${listQuery({ appId: params.appId, limit: params.limit, cursor: params.cursor })}`;
                return request(path);
            }
            sessions.list = list;
            /** One of the visitor's own assistant sessions (public). */
            async function get(id, params) {
                checkArgs("ai.sessions.get(id, { collectionId })", arguments, true);
                const { collectionId } = params;
                const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`;
                return request(path);
            }
            sessions.get = get;
            /** Add items to a visitor's assistant session (public). */
            async function append(id, params) {
                checkArgs("ai.sessions.append(id, { collectionId, items, … })", arguments, true);
                const { collectionId, items } = params, opts = __rest(params, ["collectionId", "items"]);
                const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}/append`;
                return post(path, { items, usage: opts === null || opts === void 0 ? void 0 : opts.usage });
            }
            sessions.append = append;
            /** Archive (soft-delete) a session. */
            async function remove(id, params) {
                checkArgs("ai.sessions.remove(id, { collectionId })", arguments, true);
                const { collectionId } = params;
                const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/sessions/${encodeURIComponent(id)}`;
                return del(path);
            }
            sessions.remove = remove;
        })(sessions = publicClient.sessions || (publicClient.sessions = {}));
        /**
         * Check rate limit status
         */
        async function getRateLimit(params) {
            checkArgs("ai.rateLimit.get({ collectionId, userId })", arguments, false);
            const { collectionId, userId } = params;
            const path = `/public/collection/${encodeURIComponent(collectionId)}/ai/rate-limit/${encodeURIComponent(userId)}`;
            return request(path);
        }
        publicClient.getRateLimit = getRateLimit;
    })(publicClient = aiInternal.publicClient || (aiInternal.publicClient = {}));
    // ============================================================================
    // Voice Helpers (Browser-only)
    // ============================================================================
    let voice;
    (function (voice_1) {
        /**
         * Check if voice is supported in browser
         */
        function isSupported() {
            if (typeof window === 'undefined')
                return false;
            return ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) && 'speechSynthesis' in window;
        }
        voice_1.isSupported = isSupported;
        /**
         * Listen for voice input
         */
        async function listen(language = 'en-US') {
            if (typeof window === 'undefined') {
                throw new Error('Voice input is only available in the browser');
            }
            if (!isSupported()) {
                throw new Error('Speech recognition not supported in this browser');
            }
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognition();
            recognition.lang = language;
            recognition.continuous = false;
            recognition.interimResults = false;
            return new Promise((resolve, reject) => {
                recognition.onresult = (event) => {
                    resolve(event.results[0][0].transcript);
                };
                recognition.onerror = reject;
                recognition.start();
            });
        }
        voice_1.listen = listen;
        /**
         * Speak text
         */
        async function speak(text, options) {
            if (typeof window === 'undefined') {
                throw new Error('Speech synthesis is only available in the browser');
            }
            if (!('speechSynthesis' in window)) {
                throw new Error('Speech synthesis not supported in this browser');
            }
            const utterance = new SpeechSynthesisUtterance(text);
            if (options === null || options === void 0 ? void 0 : options.rate)
                utterance.rate = options.rate;
            if (options === null || options === void 0 ? void 0 : options.voice) {
                const voices = speechSynthesis.getVoices();
                const voice = voices.find(v => v.name === options.voice);
                if (voice)
                    utterance.voice = voice;
            }
            return new Promise((resolve) => {
                utterance.onend = () => resolve();
                speechSynthesis.speak(utterance);
            });
        }
        voice_1.speak = speak;
    })(voice = aiInternal.voice || (aiInternal.voice = {}));
    // ============================================================================
    // Legacy Methods (backwards compatibility)
    // ============================================================================
    /**
     * Generate an image via AI (admin)
     */
    async function generateImage(named) {
        checkArgs("ai.admin.generateImage({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/generateImage`;
        return post(path, params);
    }
    aiInternal.generateImage = generateImage;
    /**
     * Search stock photos or similar via AI (admin)
     */
    async function searchPhotos(named) {
        checkArgs("ai.admin.searchPhotos({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/searchPhotos`;
        // The API wraps the photos in an envelope — the array is on `.results`.
        return post(path, params);
    }
    aiInternal.searchPhotos = searchPhotos;
    /**
     * Upload a file for AI usage (admin). Pass FormData for binary uploads.
     */
    async function uploadFile(named) {
        checkArgs("ai.admin.uploadFile({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/uploadFile`;
        return post(path, params);
    }
    aiInternal.uploadFile = uploadFile;
    /**
     * Create or warm a cache for AI (admin)
     */
    async function createCache(named) {
        checkArgs("ai.admin.createCache({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/ai/createCache`;
        return post(path, params);
    }
    aiInternal.createCache = createCache;
    // ============================================================================
    // Client tools (kind c) — front-end tools the model calls, executed in the page
    // ============================================================================
    /**
     * Declare a client tool + its browser-side handler. The `declaration` (name/description/input) is
     * sent to the model; the `handler` runs in the page when the model calls it — so it can touch the
     * DOM, the user's session, local state, etc. Pair with `runWithClientTools`.
     */
    function defineClientTool(name, spec, handler) {
        const declaration = { name, description: spec === null || spec === void 0 ? void 0 : spec.description, input: spec === null || spec === void 0 ? void 0 : spec.input };
        return { declaration, handler };
    }
    aiInternal.defineClientTool = defineClientTool;
    /**
     * Run an agent conversation that can call CLIENT tools, resolving them in the browser automatically.
     * Drives the suspend/resume loop: call the agent → if it suspends on a client tool
     * (`status:'requires_action'`), run the matching handler(s), append their outputs, and resubmit —
     * until a final answer. Built-ins + app functions ride along via `toolbelt`. Only declared tools run
     * (a call for an unknown tool throws), and each runs with the user's own auth.
     */
    async function runWithClientTools(params) {
        checkArgs("ai.runWithClientTools({ collectionId, … })", arguments, false);
        const { collectionId } = params, opts = __rest(params, ["collectionId"]);
        const { tools, surface = 'admin', maxRounds = 8 } = opts;
        const byName = new Map(tools.map((t) => [t.declaration.name, t]));
        const clientTools = tools.map((t) => t.declaration);
        const toolbelt = Object.assign(Object.assign({}, (opts.toolbelt || {})), { clientTools });
        let input = opts.input;
        for (let round = 0; round < maxRounds; round++) {
            const body = { input, instructions: opts.instructions, model: opts.model, maxSteps: opts.maxSteps, toolbelt };
            const res = surface === 'public'
                ? await publicClient.agentRun(Object.assign({ collectionId }, body))
                : await agent.run(Object.assign({ collectionId }, body));
            if (!res || res.status !== 'requires_action')
                return res;
            const outputs = [];
            for (const call of (res.client_tool_calls || [])) {
                const tool = byName.get(call.name);
                if (!tool)
                    throw new Error(`runWithClientTools: model called undeclared client tool "${call.name}"`);
                const out = await tool.handler(call.args || {});
                outputs.push({ type: 'function_call_output', call_id: call.callId, output: typeof out === 'string' ? out : JSON.stringify(out !== null && out !== void 0 ? out : null) });
            }
            input = [...(res.items || []), ...outputs];
        }
        throw new Error('runWithClientTools: exceeded maxRounds without a final answer');
    }
    aiInternal.runWithClientTools = runWithClientTools;
})(aiInternal || (aiInternal = {}));
// What `ai.sessions.adminIf` and `ai.agent.adminIf` hand back: the same functions as in `ai` below.
const sessionsPublic = {
    create: aiInternal.publicClient.sessions.create,
    list: aiInternal.publicClient.sessions.list,
    get: aiInternal.publicClient.sessions.get,
    append: aiInternal.publicClient.sessions.append,
    remove: aiInternal.publicClient.sessions.remove,
};
const sessionsAdmin = {
    stats: aiInternal.sessions.stats,
    create: aiInternal.sessions.create,
    list: aiInternal.sessions.list,
    get: aiInternal.sessions.get,
    append: aiInternal.sessions.append,
    remove: aiInternal.sessions.remove,
};
function sessionsAdminIf(isAdmin) {
    return pickAdmin('ai.sessions', isAdmin, sessionsAdmin, sessionsPublic);
}
const agentPublic = {
    run: aiInternal.publicClient.agentRun,
};
const agentAdmin = {
    run: aiInternal.agent.run,
    listTools: aiInternal.agent.listTools,
};
function agentAdminIf(isAdmin) {
    return pickAdmin('ai.agent', isAdmin, agentAdmin, agentPublic);
}
/** The assistant: chat and responses, models, saved sessions, speech and usage limits. */
export const ai = {
    /** Talk to a model: the Responses API and OpenAI-compatible chat completions. */
    chat: {
        /** The Responses API: one request in, text or tool calls back, streamed or whole. */
        responses: {
            /** The calls that need an admin sign-in. */
            admin: {
                create: aiInternal.chat.responses.create,
            },
        },
        /** OpenAI-compatible chat completions, for code written against that shape. */
        completions: {
            /** The calls that need an admin sign-in. */
            admin: {
                create: aiInternal.chat.completions.create,
            },
        },
    },
    /** The models a collection can use. */
    models: {
        /** The calls that need an admin sign-in. */
        admin: {
            list: aiInternal.models.list,
            get: aiInternal.models.get,
        },
    },
    /**
     * Saved assistant conversations. The plain calls are a visitor's own; `ai.sessions.admin` is the
     * business's view of them all. Create one, then pass its id as `session_id` to a chat or agent call.
     */
    sessions: {
        create: aiInternal.publicClient.sessions.create,
        list: aiInternal.publicClient.sessions.list,
        get: aiInternal.publicClient.sessions.get,
        append: aiInternal.publicClient.sessions.append,
        remove: aiInternal.publicClient.sessions.remove,
        /** Every conversation, as the business sees them. Needs an admin sign-in. */
        admin: {
            stats: aiInternal.sessions.stats,
            create: aiInternal.sessions.create,
            list: aiInternal.sessions.list,
            get: aiInternal.sessions.get,
            append: aiInternal.sessions.append,
            remove: aiInternal.sessions.remove,
        },
        /** `ai.sessions.admin` or the visitor's own calls, by the `isAdmin` the host passed in. It makes no request. */
        adminIf: sessionsAdminIf,
    },
    /** The assistant's per-person usage limits: a visitor reads their own; the business can reset one. */
    rateLimit: {
        get: aiInternal.publicClient.getRateLimit,
        /** The calls that need an admin sign-in. */
        admin: {
            reset: aiInternal.rateLimit.reset,
        },
    },
    /** Turn content into a spoken, two-voice podcast, and follow the job. */
    podcasts: {
        /** The calls that need an admin sign-in. */
        admin: {
            generate: aiInternal.podcast.generate,
            getStatus: aiInternal.podcast.getStatus,
        },
    },
    /** Text to speech. */
    tts: {
        /** The calls that need an admin sign-in. */
        admin: {
            generate: aiInternal.tts.generate,
        },
    },
    /** A visitor's earlier, unsaved conversation by its id: read it. `ai.sessions` replaces it for saved ones. */
    getSession: aiInternal.publicClient.getSession,
    /** Clear a visitor's earlier, unsaved conversation by its id. */
    clearSession: aiInternal.publicClient.clearSession,
    /** Voice in the browser: listen to the person and speak a reply. */
    voice: {
        isSupported: aiInternal.voice.isSupported,
        listen: aiInternal.voice.listen,
        speak: aiInternal.voice.speak,
    },
    /** The guide: the assistant a visitor talks to on a site or app, including a hand-over to a person. */
    guide: {
        get: guideApi.get,
        start: guideApi.start,
        teamChat: guideApi.teamChat,
    },
    /** What is on screen, in words: an app tells the host, so the assistant can talk about it. */
    content: {
        provide: contentApi.provide,
        request: contentApi.request,
    },
    /** A live, spoken conversation with the assistant. */
    live: {
        start: startLive,
    },
    /** The agent: the tool loop. The plain call is the one for visitors; `ai.agent.admin` is the server-side agent. */
    agent: {
        run: aiInternal.publicClient.agentRun,
        /** The server-side agent, with every tool the business allows. Needs an admin sign-in. */
        admin: {
            run: aiInternal.agent.run,
            listTools: aiInternal.agent.listTools,
        },
        /** `ai.agent.admin` or the visitors' agent, by the `isAdmin` the host passed in. It makes no request. */
        adminIf: agentAdminIf,
    },
    /** Run one of the platform's built-in server tools directly, without a model. */
    tools: {
        /** The calls that need an admin sign-in. */
        admin: {
            run: aiInternal.tools.run,
        },
    },
    defineClientTool: aiInternal.defineClientTool,
    runWithClientTools: aiInternal.runWithClientTools,
    /** Skills apps can call by name with structured input: list them and run one. */
    skills: {
        /** The calls that need an admin sign-in. */
        admin: {
            list: aiInternal.skills.list,
            run: aiInternal.skills.run,
        },
    },
    /** The calls that need an admin sign-in. */
    admin: {
        catalog: aiInternal.catalog,
        generateImage: aiInternal.generateImage,
        searchPhotos: aiInternal.searchPhotos,
        uploadFile: aiInternal.uploadFile,
        createCache: aiInternal.createCache,
    },
};
