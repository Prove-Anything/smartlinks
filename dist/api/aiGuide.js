// The customer guide, and "what's on my screen" for AI (browser side of prove docs/design/customer-assistant.md).
//
//   ai.guide.get({ collectionId, surface })   is the guide on here, its name, modes and opening questions
//   ai.guide.start({ collectionId, … })       a live conversation with it, by voice or by text
//   ai.guide.teamChat(sessionId, { collectionId, onMessages }) after a hand-over: the visitor's chat with a person at the business
//   ai.content.provide(handler)               an app says what its screen shows, in words
//   ai.content.request(options)               a host asks the app on screen what it shows
//
// The guide runs as the visitor (anonymous, or signed in with Auth Kit). Everything that shapes it — its
// instructions, voice and tools — is fixed by SmartLinks when the conversation starts; the page only says
// where the visitor is and what is on their screen.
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
import { post, request } from '../http.js';
import { startLive } from '../live.js';
const base = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/ai/guide`;
export var guide;
(function (guide) {
    /** Is the guide on for this surface, and how does it present itself? */
    async function get(params) {
        checkArgs("ai.guide.get({ collectionId, surface })", arguments, false);
        const { collectionId, surface } = params;
        return request(`${base(collectionId)}${surface ? `?surface=${surface}` : ''}`);
    }
    guide.get = get;
    /** Start a live conversation with the guide. Resolves once connected; the handle pauses, stops, sends text. */
    async function start(params) {
        checkArgs("ai.guide.start({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        let handoff = null;
        let live = null;
        const said = (r) => {
            var _a;
            const o = (r && typeof r === 'object' ? r : {});
            const err = (_a = o['error']) !== null && _a !== void 0 ? _a : (o['result'] && typeof o['result'] === 'object' ? o['result']['error'] : undefined);
            return err ? { ok: false, message: String(err) } : { ok: true };
        };
        const failed = (e) => ({ ok: false, message: (e === null || e === void 0 ? void 0 : e.message) || "That didn't work." });
        const language = options.language || (typeof navigator !== 'undefined' ? (navigator.language || '').split('-')[0] : '') || undefined;
        const screenTools = {
            read_screen: async () => {
                var _a;
                const s = options.readScreen ? await options.readScreen() : await content.request({ timeoutMs: 1500 });
                return s && s.content ? { title: (_a = s.title) !== null && _a !== void 0 ? _a : null, content: String(s.content).slice(0, 12000) } : { error: 'Nothing to read on the screen right now.' };
            },
            show_app: async (args) => {
                var _a, _b;
                if (!options.showApp)
                    return { error: "That can't be opened from here." };
                await options.showApp(String((_a = args['appId']) !== null && _a !== void 0 ? _a : ''));
                return { opened: String((_b = args['appId']) !== null && _b !== void 0 ? _b : '') };
            },
            go_to: async (args) => {
                var _a;
                const id = String((_a = args['productId']) !== null && _a !== void 0 ? _a : '');
                if (!id)
                    return { error: 'Which product?' };
                if (!options.goTo)
                    return { error: "That can't be opened from here." };
                await options.goTo(id);
                return { opened: id };
            },
            offer_person: async () => {
                var _a;
                if (!handoff)
                    return { error: 'There is no way to reach a person set up.' };
                await ((_a = options.offerPerson) === null || _a === void 0 ? void 0 : _a.call(options, handoff));
                return { shown: handoff.kind };
            },
        };
        // The chat so far, for a hand-over: what the visitor typed and what the guide answered (a page that shows
        // more, such as what was said by voice, passes its own transcript to send()).
        const turns = [];
        const opts = {
            mode: options.mode,
            build: 'sdk-guide-1',
            screenTools,
            endpoints: {
                mint: async () => {
                    var _a, _b, _c;
                    const reply = await post(`${base(collectionId)}/session`, {
                        surface: options.surface,
                        mode: options.mode,
                        productId: (_a = options.productId) !== null && _a !== void 0 ? _a : undefined,
                        proofId: (_b = options.proofId) !== null && _b !== void 0 ? _b : undefined,
                        apps: options.apps,
                        where: options.where,
                        language,
                        screen: options.screen,
                        // What this page can put on screen: tools that need it are offered only then.
                        abilities: { confirm: !!options.onConfirm, handOver: !!options.onHandOver },
                    });
                    handoff = (_c = reply.handoff) !== null && _c !== void 0 ? _c : null;
                    return reply;
                },
                tool: (name, args, sessionId) => post(`${base(collectionId)}/tool`, { name, args, sessionId }),
                event: (event) => { void post(`${base(collectionId)}/event`, event).catch(() => undefined); },
                // What each reply used: the business is charged for it. One retry; a repeat is counted once.
                usage: (report) => {
                    const send = () => post(`${base(collectionId)}/usage`, report);
                    void send().catch(() => new Promise((r) => setTimeout(r, 3000)).then(send)).catch(() => undefined);
                },
            },
            onToolReply: async (name, reply, args) => {
                var _a, _b;
                if (reply['show'])
                    (_a = options.onShow) === null || _a === void 0 ? void 0 : _a.call(options, reply['show']);
                if (reply['navigate'])
                    await ((_b = options.openPage) === null || _b === void 0 ? void 0 : _b.call(options, reply['navigate']));
                const confirm = reply['confirm'];
                if (confirm && options.onConfirm) {
                    let answered = false;
                    options.onConfirm({ title: confirm.title }, {
                        yes: async () => {
                            var _a;
                            if (answered)
                                return { ok: false, message: 'Already answered.' };
                            answered = true;
                            try {
                                const out = await post(`${base(collectionId)}/tool`, { name, args: args !== null && args !== void 0 ? args : {}, sessionId: live === null || live === void 0 ? void 0 : live.session(), confirm: confirm.token });
                                const r = said(out);
                                live === null || live === void 0 ? void 0 : live.report(r.ok ? `[Done] ${JSON.stringify((_a = out['result']) !== null && _a !== void 0 ? _a : null).slice(0, 4000)}` : `[Done] It didn't work: ${r.message}`);
                                return r;
                            }
                            catch (e) {
                                const r = failed(e);
                                live === null || live === void 0 ? void 0 : live.report(`[Done] It didn't work: ${r.message}`);
                                return r;
                            }
                        },
                        no: () => {
                            if (answered)
                                return;
                            answered = true;
                            live === null || live === void 0 ? void 0 : live.report('[Declined] The visitor chose not to go ahead.');
                        },
                    });
                }
                const form = reply['handOver'];
                if (form && options.onHandOver) {
                    options.onHandOver({ summary: String(form.summary || ''), needEmail: !!form.needEmail }, async (input) => {
                        var _a;
                        try {
                            const out = await post(`${base(collectionId)}/handover`, {
                                sessionId: live === null || live === void 0 ? void 0 : live.session(), message: input.message, email: input.email, name: input.name,
                                transcript: ((_a = input.transcript) !== null && _a !== void 0 ? _a : turns).slice(-40),
                            });
                            live === null || live === void 0 ? void 0 : live.report((out === null || out === void 0 ? void 0 : out.chat)
                                ? '[Handed over] The message has gone to the business. A person will answer here in this chat, or by email if the visitor has left by then.'
                                : '[Handed over] The message has gone to the business; they will reply by email.');
                            return { ok: true, chat: !!(out === null || out === void 0 ? void 0 : out.chat) };
                        }
                        catch (e) {
                            return failed(e);
                        }
                    });
                }
            },
            onState: options.onState,
            onCaption: options.onCaption,
            onReply: (text) => {
                var _a;
                if (text)
                    turns.push({ who: 'guide', text });
                (_a = options.onReply) === null || _a === void 0 ? void 0 : _a.call(options, text);
            },
            onError: options.onError,
            onMuted: options.onMuted,
        };
        live = await startLive(opts);
        const say = live.send;
        live.send = (text) => {
            if (text && text.trim())
                turns.push({ who: 'visitor', text: text.trim() });
            say(text);
        };
        return live;
    }
    guide.start = start;
    /**
     * After a hand-over: the visitor's chat with a person at the business (null if this conversation wasn't
     * handed over). Keep the session id (handle.session()) to open it again after the page reloads.
     */
    async function teamChat(sessionId, options) {
        var _a;
        const { collectionId } = options;
        const path = `${base(collectionId)}/chat?sessionId=${encodeURIComponent(sessionId)}`;
        let all = [];
        let closed = false;
        let stream = null;
        let poll = null;
        let renew = null;
        let reading = null;
        const merge = (list) => {
            let changed = false;
            for (const m of list) {
                if (!all.some((x) => x.id === m.id)) {
                    all.push(m);
                    changed = true;
                }
            }
            if (!changed)
                return;
            all = [...all].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
            options.onMessages([...all]);
        };
        const openStream = (live) => {
            if (closed || typeof EventSource === 'undefined' || live.transport !== 'sse' || !live.url)
                return;
            stream === null || stream === void 0 ? void 0 : stream.close();
            stream = new EventSource(live.url);
            stream.onmessage = () => { void read(false); };
            // The stream's key lasts an hour: a new one shortly before.
            if (renew)
                clearTimeout(renew);
            const wait = Math.max(60000, (live.expiresAt || Date.now() + 3600000) - Date.now() - 120000);
            renew = setTimeout(() => { void read(true); }, wait);
        };
        const read = (live) => {
            if (closed)
                return Promise.resolve(null);
            if (reading && !live)
                return reading;
            const last = all.length ? all[all.length - 1].at : null;
            const run = request(`${path}${last ? `&after=${encodeURIComponent(last)}` : ''}${live ? '&live=1' : ''}`)
                .then((r) => {
                merge(r.messages || []);
                if (live && r.live)
                    openStream(r.live);
                return r;
            })
                .catch(() => null)
                .finally(() => { if (reading === run)
                reading = null; });
            reading = run;
            return run;
        };
        const first = await request(`${path}&live=1`);
        if (!first.handedOver)
            return null;
        merge(first.messages || []);
        if (first.live)
            openStream(first.live);
        // Checking in keeps the chat counted as open (and catches anything the stream missed).
        poll = setInterval(() => { void read(false); }, Math.max(10000, (_a = options.pollMs) !== null && _a !== void 0 ? _a : 30000));
        return {
            sessionId,
            messages: () => [...all],
            send: async (text) => {
                if (closed)
                    return { ok: false, message: 'This chat is closed.' };
                try {
                    const out = await post(`${base(collectionId)}/chat`, { sessionId, text });
                    if (out.message)
                        merge([out.message]);
                    return { ok: true };
                }
                catch (e) {
                    return { ok: false, message: (e === null || e === void 0 ? void 0 : e.message) || "That didn't send." };
                }
            },
            close: () => {
                closed = true;
                stream === null || stream === void 0 ? void 0 : stream.close();
                stream = null;
                if (poll)
                    clearInterval(poll);
                if (renew)
                    clearTimeout(renew);
            },
        };
    }
    guide.teamChat = teamChat;
})(guide || (guide = {}));
const REQUEST = 'smartlinks:ai-content-request';
const REPLY = 'smartlinks:ai-content';
const local = new Set();
export var content;
(function (content) {
    /**
     * An app says what its screen shows, in words (an exhibit's text, a recipe, a form's purpose). Called
     * whenever an assistant needs it. Works in an iframe (the host asks by message) and in the same page
     * (a direct component). Returns a function that stops providing.
     */
    function provide(handler) {
        local.add(handler);
        let onMessage = null;
        if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
            onMessage = (e) => {
                const d = e.data;
                if (e.source !== window.parent || !d || d.type !== REQUEST || !d.id)
                    return;
                void Promise.resolve(handler({ reason: d.reason }))
                    .catch(() => null)
                    .then((c) => window.parent.postMessage({ type: REPLY, id: d.id, content: c !== null && c !== void 0 ? c : null }, '*'));
            };
            window.addEventListener('message', onMessage);
        }
        return () => {
            local.delete(handler);
            if (onMessage)
                window.removeEventListener('message', onMessage);
        };
    }
    content.provide = provide;
    /**
     * A host asks what the app on screen shows: an app in an iframe (pass its window as `frame`), or apps in
     * this page that called `provide`. Resolves null if nothing answers within the time.
     */
    async function request(options = {}) {
        var _a;
        const timeoutMs = (_a = options.timeoutMs) !== null && _a !== void 0 ? _a : 1000;
        if (options.frame) {
            const frame = options.frame;
            const id = Math.random().toString(36).slice(2);
            return new Promise((resolve) => {
                const done = (c) => { clearTimeout(timer); window.removeEventListener('message', onMessage); resolve(c); };
                const onMessage = (e) => {
                    var _a;
                    const d = e.data;
                    if (e.source === frame && d && d.type === REPLY && d.id === id)
                        done((_a = d.content) !== null && _a !== void 0 ? _a : null);
                };
                const timer = setTimeout(() => done(null), timeoutMs);
                window.addEventListener('message', onMessage);
                frame.postMessage({ type: REQUEST, id, reason: options.reason }, '*');
            });
        }
        for (const handler of [...local].reverse()) {
            const c = await Promise.race([
                Promise.resolve(handler({ reason: options.reason })).catch(() => null),
                new Promise((r) => setTimeout(() => r(null), timeoutMs)),
            ]);
            if (c && c.content)
                return c;
        }
        return null;
    }
    content.request = request;
})(content || (content = {}));
export { startLive };
