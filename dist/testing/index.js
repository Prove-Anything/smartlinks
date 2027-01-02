// src/testing/index.ts
//
// Local test harness for SmartLinks server functions — importable as
// `@proveanything/smartlinks/testing`. It builds a `ctx` that matches the runtime
// contract AND enforces the declared capability envelope, so a function fails locally
// the same way it would after deploy — no "deploy and pray".
//
// Fidelity (documented in docs/server-functions.md "Testing & preview"):
//  - Capabilities are enforced EXACTLY as declared in the manifest `def` — pass the def
//    itself so "tested" can't drift from "declared".
//  - `ctx.sl` delegates to an impl you inject: your live SDK for real reads/writes, or
//    omit it for pure unit tests (methods return a stub result instead of hitting the
//    network — control flow + capability enforcement still run).
//  - `ctx.secrets` are FIXTURES you provide; real sealed secrets are server-only and
//    never resolvable locally.
//  - `ctx.fetch` is gated by the `network` capability just like production.
//  - Without an injected impl, appRecords / counters / contacts / interactions / messages / bookings run against
//    an in-memory store with the platform's rules (claim: singletonPer + customId; contacts by
//    email/phone, fill-empty only; bookings: capacity, per-person limits, no overlapping time,
//    idempotent creates), so idempotency, "never two of the same number" and "never oversold" are
//    testable. Inspect it via `ctx.memory`.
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
import { bookingsMemoryImpl, createBookingsMemory } from './bookingsMemory.js';
export class CapabilityError extends Error {
    constructor(capability, message) {
        super(message || `capability not granted: ${capability}`);
        this.code = 'CAPABILITY_DENIED';
        this.name = 'CapabilityError';
        this.capability = capability;
    }
}
// The SAME grammar the server enforces (prove server/services/functions/validate.js).
function parseCapabilities(list = []) {
    const sl = new Set();
    const secrets = new Set();
    const networkHosts = new Set();
    let networkAll = false;
    for (const raw of list || []) {
        const cap = String(raw || '').trim();
        if (!cap)
            continue;
        if (cap === 'network') {
            networkAll = true;
            continue;
        }
        if (cap.startsWith('network:')) {
            networkHosts.add(cap.slice(8).toLowerCase());
            continue;
        }
        if (cap.startsWith('secrets:')) {
            secrets.add(cap.slice(8));
            continue;
        }
        if (cap.startsWith('sl:')) {
            sl.add(cap.slice(3));
            continue;
        }
    }
    return { sl, secrets, networkAll, networkHosts };
}
function allowsSl(p, resource, op) {
    if (p.sl.has(`${resource}:${op}`))
        return true;
    if (op === 'read' && p.sl.has(`${resource}:write`))
        return true; // write implies read
    return false;
}
/** A fresh in-memory store — pass the same one to several test contexts to simulate concurrent callers. */
export function createFunctionTestMemory() {
    return { records: [], counters: {}, contacts: [], interactions: [], messages: [], bookings: createBookingsMemory(), transactions: {}, history: [] };
}
const stub = (method, args) => ({ __stub: true, method, args });
/**
 * Build a capability-enforcing test ctx for a server function. Run your handler with it:
 *
 *   const ctx = createFunctionTestContext({ def, caller: { userId: 'me' }, secrets: { k: 'v' } })
 *   const result = await myHandler(ctx, { method: 'POST', body: { … } })
 *
 * A ctx.sl / ctx.secrets / ctx.fetch call not covered by `def.capabilities` throws
 * CapabilityError — exactly as it would in production.
 */
export function createFunctionTestContext(opts) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j;
    const def = opts.def || {};
    const parsed = parseCapabilities(def.capabilities || []);
    const impl = opts.sl || {};
    const logs = [];
    const gated = (resource, op, fn, name) => async (...args) => {
        if (!allowsSl(parsed, resource, op))
            throw new CapabilityError(`sl:${resource}:${op}`);
        return fn ? fn(...args) : stub(`${resource}.${name}`, args);
    };
    const mem = opts.memory || createFunctionTestMemory();
    // A memory built before history / transactions / messages existed still works.
    mem.messages = mem.messages || [];
    mem.history = mem.history || [];
    mem.transactions = mem.transactions || {};
    const ar = impl.appRecords || {};
    const pr = impl.products || {};
    const at = impl.attestations || {};
    // In-memory records with the platform's unique keys (used when no appRecords impl is injected).
    const singletonKey = (f) => {
        const t = f.recordType || 'default';
        switch (f.singletonPer) {
            case 'collection': return `${t}:collection`;
            case 'product': return f.productId ? `${t}:product:${f.productId}` : null;
            case 'variant': return f.productId && f.variantId ? `${t}:variant:${f.productId}:${f.variantId}` : null;
            case 'batch': return f.productId && f.batchId ? `${t}:batch:${f.productId}:${f.batchId}` : null;
            case 'proof': return f.proofId ? `${t}:proof:${f.proofId}` : null;
            default: return null;
        }
    };
    const customKey = (f) => {
        const c = f.customId == null ? '' : String(f.customId).trim().toLowerCase();
        return c ? [f.recordType || 'default', f.scopeType || '', f.scopeId || '', f.sourceSystem || '', c].join('|') : null;
    };
    let nextRecordId = 1;
    const memRecords = {
        create: async (fields) => {
            const rec = Object.assign({ id: `rec-${nextRecordId++}`, recordType: 'default', data: {}, admin: {}, status: 'active', createdAt: new Date().toISOString() }, fields);
            mem.records.push(rec);
            return Object.assign({}, rec);
        },
        claim: async (fields) => {
            const sk = singletonKey(fields);
            const ck = customKey(fields);
            if (fields.singletonPer && !sk)
                throw Object.assign(new Error(`claim: singletonPer "${fields.singletonPer}" needs its anchor id`), { code: 'INVALID_CLAIM' });
            if (!sk && !ck)
                throw Object.assign(new Error('claim: give the record a unique key — singletonPer (+ anchor) or customId'), { code: 'INVALID_CLAIM' });
            const bySingleton = sk ? mem.records.find((r) => !r.deletedAt && singletonKey(r) === sk) : null;
            if (bySingleton)
                return { record: Object.assign({}, bySingleton), created: false, conflict: 'singleton' };
            const byCustom = ck ? mem.records.find((r) => customKey(r) === ck) : null; // deleted records keep their customId
            if (byCustom)
                return { record: Object.assign({}, byCustom), created: false, conflict: 'customId' };
            return { record: await memRecords.create(fields), created: true };
        },
        get: async (id) => { const r = mem.records.find((x) => x.id === id); return r ? Object.assign({}, r) : null; },
        update: async (id, fields) => { const r = mem.records.find((x) => x.id === id); if (!r)
            return null; Object.assign(r, fields); return Object.assign({}, r); },
        delete: async (id) => { const r = mem.records.find((x) => x.id === id); if (r)
            r.deletedAt = new Date().toISOString(); return {}; },
        all: async (recordType) => mem.records.filter((r) => !r.deletedAt && r.recordType === recordType).map((r) => (Object.assign({}, r))),
        // Numbers in data changed in place, with atLeast / atMost checked after the change (as the platform).
        adjust: async (id, by = {}, opts = {}) => {
            var _a, _b;
            const r = mem.records.find((x) => x.id === id && !x.deletedAt);
            if (!r)
                throw Object.assign(new Error('Record not found'), { code: 'NOT_FOUND', statusCode: 404 });
            const data = r.data || {};
            const keys = [...new Set([...Object.keys(by), ...Object.keys(opts.atLeast || {}), ...Object.keys(opts.atMost || {})])];
            const bad = keys.find((k) => data[k] != null && typeof data[k] !== 'number');
            if (bad)
                throw Object.assign(new Error(`data.${bad} isn't a number, so it can't be adjusted`), { code: 'NOT_A_NUMBER', statusCode: 400, key: bad });
            const next = {};
            for (const k of keys)
                next[k] = ((_a = data[k]) !== null && _a !== void 0 ? _a : 0) + ((_b = by[k]) !== null && _b !== void 0 ? _b : 0);
            const broken = Object.entries(opts.atLeast || {}).some(([k, n]) => next[k] < n) || Object.entries(opts.atMost || {}).some(([k, n]) => next[k] > n);
            if (broken)
                throw Object.assign(new Error('The change would break its condition (atLeast / atMost)'), { code: 'CONDITION_FAILED', statusCode: 409, current: Object.fromEntries(keys.map((k) => { var _a; return [k, (_a = data[k]) !== null && _a !== void 0 ? _a : 0]; })) });
            r.data = Object.assign(Object.assign({}, data), Object.fromEntries(Object.keys(by).map((k) => [k, next[k]])));
            return Object.assign({}, r);
        },
        // count / sum: / avg: / min: / max: over data numbers, grouped by top-level fields or data keys
        // ('data.location'); filters.data (exact) as the platform. A simple stand-in for tests.
        aggregate: async (params = {}) => {
            const { groupBy = [], metrics = ['count'], filters = {} } = params || {};
            const rows = mem.records.filter((r) => !r.deletedAt &&
                (!filters.record_type || r.recordType === filters.record_type) &&
                (!filters.status || r.status === filters.status) &&
                Object.entries(filters.data || {}).every(([k, v]) => (Array.isArray(v) ? v.map(String) : [String(v)]).includes(String((r.data || {})[k]))));
            const field = (r, f) => (f.startsWith('data.') ? (r.data || {})[f.slice(5)] : r[f === 'record_type' ? 'recordType' : f]);
            const measure = (set) => {
                const out = {};
                for (const m of metrics) {
                    if (m === 'count') {
                        out.count = set.length;
                        continue;
                    }
                    const [fn, key] = String(m).split(':');
                    const nums = set.map((r) => (r.data || {})[key]).filter((v) => typeof v === 'number');
                    const sum = nums.reduce((a, b) => a + b, 0);
                    out[`${fn}_${key}`] = !nums.length ? null : fn === 'sum' ? sum : fn === 'avg' ? sum / nums.length : fn === 'min' ? Math.min(...nums) : Math.max(...nums);
                }
                return out;
            };
            if (!groupBy.length)
                return measure(rows);
            const buckets = new Map();
            for (const r of rows) {
                const key = JSON.stringify(groupBy.map((f) => { var _a; return (_a = field(r, f)) !== null && _a !== void 0 ? _a : null; }));
                if (!buckets.has(key))
                    buckets.set(key, []);
                buckets.get(key).push(r);
            }
            return { groups: [...buckets].map(([key, set]) => (Object.assign(Object.assign({}, Object.fromEntries(groupBy.map((f, i) => [f, JSON.parse(key)[i]]))), measure(set)))) };
        },
        // Simple equality filter on top-level fields (recordType, proofId, customId, status, …).
        query: async (params = {}) => {
            const _a = params || {}, { limit, offset, sort } = _a, where = __rest(_a, ["limit", "offset", "sort"]);
            const all = mem.records.filter((r) => !r.deletedAt && Object.entries(where).every(([k, v]) => r[k] === v));
            const from = offset || 0;
            const size = limit || 200;
            const data = all.slice(from, from + size).map((r) => (Object.assign({}, r)));
            // Same envelope as the platform: { data, pagination }.
            return { data, pagination: { total: all.length, limit: size, offset: from, hasMore: from + data.length < all.length } };
        },
    };
    // The app's history, in memory (newest first when read, like the platform).
    let nextEventId = 1;
    const memLog = (type, data = {}, opts = {}) => {
        var _a;
        if (typeof type !== 'string' || !/^[a-z][a-z0-9._-]{0,63}$/.test(type))
            throw Object.assign(new Error('history type: lowercase letters, digits and . _ - (e.g. "stock.moved")'), { code: 'INVALID_INPUT', statusCode: 400 });
        const ev = { id: `ev-${nextEventId++}`, at: new Date().toISOString(), type, entityId: (_a = opts.entityId) !== null && _a !== void 0 ? _a : null, data: data || {}, actorType: null, actorId: null };
        mem.history.push(ev);
        return { id: ev.id };
    };
    const memHistoryQuery = async (params = {}) => {
        const types = params.types == null ? null : (Array.isArray(params.types) ? params.types : [params.types]);
        return mem.history
            .filter((e) => (!types || types.includes(e.type)) && (params.entityId == null || e.entityId === params.entityId) &&
            Object.entries(params.data || {}).every(([k, v]) => (Array.isArray(v) ? v.map(String) : [String(v)]).includes(String(e.data[k]))))
            .slice().reverse().slice(0, params.limit || 100).map((e) => (Object.assign({}, e)));
    };
    // All ops or none, like the platform: records are restored when an op fails; a repeat of an
    // idempotencyKey replays the first results.
    const memTransaction = async (ops, opts = {}) => {
        const key = opts.idempotencyKey;
        if (key && mem.transactions[key])
            return { results: mem.transactions[key], replayed: true };
        const before = JSON.parse(JSON.stringify(mem.records));
        const historyBefore = mem.history.length;
        const results = [];
        for (let i = 0; i < ops.length; i++) {
            const o = ops[i] || {};
            try {
                if (o.op === 'create')
                    results.push(await memRecords.create(o.record || {}));
                else if (o.op === 'update')
                    results.push(await memRecords.update(o.recordId, o.fields || {}));
                else if (o.op === 'adjust')
                    results.push(await memRecords.adjust(o.recordId, o.by, { atLeast: o.atLeast, atMost: o.atMost }));
                else if (o.op === 'delete') {
                    await memRecords.delete(o.recordId);
                    results.push({ deleted: o.recordId });
                }
                else if (o.op === 'log')
                    results.push({ logged: memLog(o.type, o.data, { entityId: o.entityId }).id });
                else
                    throw Object.assign(new Error(`ops[${i}].op must be create, update, adjust, delete or log`), { code: 'INVALID_INPUT', statusCode: 400 });
            }
            catch (err) {
                mem.records.splice(0, mem.records.length, ...before);
                mem.history.splice(historyBefore);
                throw Object.assign(err, { opIndex: i });
            }
        }
        if (key)
            mem.transactions[key] = results;
        return { results, replayed: false };
    };
    const recordsFn = (name) => ar[name] ? ar[name].bind(ar) : (impl.appRecords ? undefined : memRecords[name]);
    const sl = {
        appRecords: {
            create: gated('records', 'write', recordsFn('create'), 'create'),
            claim: gated('records', 'write', recordsFn('claim'), 'claim'),
            update: gated('records', 'write', recordsFn('update'), 'update'),
            upsert: gated('records', 'write', recordsFn('upsert'), 'upsert'),
            delete: gated('records', 'write', recordsFn('delete'), 'delete'),
            get: gated('records', 'read', recordsFn('get'), 'get'),
            query: gated('records', 'read', recordsFn('query'), 'query'),
            listTypes: gated('records', 'read', recordsFn('listTypes'), 'listTypes'),
            adjust: gated('records', 'write', recordsFn('adjust'), 'adjust'),
            aggregate: gated('records', 'read', recordsFn('aggregate'), 'aggregate'),
            all: gated('records', 'read', recordsFn('all'), 'all'),
        },
        userGroups: {
            members: gated('usergroups', 'read', impl.userGroups && impl.userGroups.members ? impl.userGroups.members.bind(impl.userGroups) : async (keys = []) => (opts.people || []).filter((p) => !keys.length || p.userGroups.some((k) => keys.includes(k)))
                .map((p) => { var _a, _b; return ({ userId: p.userId, name: (_a = p.name) !== null && _a !== void 0 ? _a : null, email: (_b = p.email) !== null && _b !== void 0 ? _b : null, userGroups: keys.length ? p.userGroups.filter((k) => keys.includes(k)) : [...p.userGroups] }); }), 'members'),
        },
        // Pickers, in memory: a type's records by the platform's conventions (label from data.label, then
        // name, then title; order from sortOrder), or a value list from `valueLists`.
        appOptions: {
            get: gated('records', 'read', impl.appOptions && impl.appOptions.get ? impl.appOptions.get.bind(impl.appOptions) : (impl.appRecords ? undefined : async (source) => {
                const m = /^(type|list):(.+)$/.exec(String(source || ''));
                if (!m)
                    throw Object.assign(new Error('Say what to list: type:<record type> or list:<list id>'), { code: 'BAD_SOURCE' });
                let items;
                if (m[1] === 'list') {
                    const values = (opts.valueLists || {})[m[2]];
                    if (!values)
                        throw Object.assign(new Error(`No list "${m[2]}" (pass it in valueLists)`), { code: 'NO_SUCH_LIST' });
                    items = values.map((v, i) => ({ id: v.code, label: v.label || v.code, active: v.active !== false, order: i }));
                }
                else {
                    items = mem.records.filter((r) => !r.deletedAt && r.recordType === m[2]).map((r) => {
                        var _a, _b, _c, _d, _e;
                        const d = r.data || {};
                        const order = (_a = d.sortOrder) !== null && _a !== void 0 ? _a : d.order;
                        return { id: r.id, label: String((_e = (_d = (_c = (_b = d.label) !== null && _b !== void 0 ? _b : d.name) !== null && _c !== void 0 ? _c : d.title) !== null && _d !== void 0 ? _d : r.ref) !== null && _e !== void 0 ? _e : r.id), active: !['inactive', 'archived'].includes(r.status || 'active'), order: typeof order === 'number' ? order : null };
                    }).sort((a, b) => { var _a, _b; return ((_a = a.order) !== null && _a !== void 0 ? _a : Infinity) - ((_b = b.order) !== null && _b !== void 0 ? _b : Infinity) || a.label.localeCompare(b.label); });
                }
                return { items, mode: 'all', version: String(items.length) };
            }), 'get'),
        },
        transaction: gated('records', 'write', impl.transaction ? impl.transaction : (impl.appRecords ? undefined : async (ops, opts) => {
            if (Array.isArray(ops) && ops.some((o) => o && o.op === 'log') && !allowsSl(parsed, 'history', 'write'))
                throw new CapabilityError('sl:history:write');
            return memTransaction(ops, opts);
        }), 'transaction'),
        history: {
            log: gated('history', 'write', async (type, data, opts) => memLog(type, data, opts), 'log'),
            query: gated('history', 'read', memHistoryQuery, 'query'),
        },
        products: {
            get: gated('products', 'read', pr.get && pr.get.bind(pr), 'get'),
            query: gated('products', 'read', pr.query && pr.query.bind(pr), 'query'),
            create: gated('products', 'write', pr.create && pr.create.bind(pr), 'create'),
            update: gated('products', 'write', pr.update && pr.update.bind(pr), 'update'),
        },
        attestations: {
            create: gated('attestations', 'write', at.create && at.create.bind(at), 'create'),
        },
    };
    // appData — own-data (capability-gated only, no role gate). Delegates to a provided impl, else a
    // built-in in-memory store so read-modify-write (e.g. a counter) works across calls in one test.
    const ad = impl.appData || {};
    const memConfig = {};
    const memData = {};
    const deepMerge = (t, s) => { for (const k of Object.keys(s || {}))
        t[k] = (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) ? deepMerge(t[k] || {}, s[k]) : s[k]; return t; };
    const makeAppData = () => ({
        get: gated('data', 'read', ad.get ? ad.get.bind(ad) : (async () => (Object.assign({}, memConfig))), 'get'),
        set: gated('data', 'write', ad.set ? ad.set.bind(ad) : (async (data) => deepMerge(memConfig, data)), 'set'),
        getData: gated('data', 'read', ad.getData ? ad.getData.bind(ad) : (async (opts = {}) => (opts.dataId ? memData[opts.dataId] : Object.values(memData))), 'getData'),
        setData: gated('data', 'write', ad.setData ? ad.setData.bind(ad) : (async (data, opts = {}) => { if (opts.dataId)
            memData[opts.dataId] = data; return data; }), 'setData'),
        delete: gated('data', 'write', ad.delete ? ad.delete.bind(ad) : (async (opts = {}) => { if (opts.dataId)
            delete memData[opts.dataId];
        else
            for (const k of Object.keys(memConfig))
                delete memConfig[k]; }), 'delete'),
    });
    sl.appData = Object.assign(makeAppData(), { global: makeAppData(), collection: makeAppData() });
    const cn = impl.counters || {};
    sl.counters = {
        next: gated('data', 'write', cn.next ? cn.next.bind(cn) : (async (name, o = {}) => {
            var _a, _b;
            const start = (_a = o.start) !== null && _a !== void 0 ? _a : 1;
            const by = (_b = o.by) !== null && _b !== void 0 ? _b : 1;
            mem.counters[name] = mem.counters[name] == null ? start : mem.counters[name] + by;
            return mem.counters[name];
        }), 'counters.next'),
        get: gated('data', 'read', cn.get ? cn.get.bind(cn) : (async (name) => { var _a; return (_a = mem.counters[name]) !== null && _a !== void 0 ? _a : null; }), 'counters.get'),
    };
    const tg = impl.tags || {};
    sl.tags = {
        resolve: gated('tags', 'read', tg.resolve ? tg.resolve.bind(tg) : (async (id) => {
            const s = String(id || '');
            const i = s.indexOf('-');
            if (i <= 0 || i >= s.length - 1)
                return null;
            if (opts.knownTags && !opts.knownTags.includes(s))
                return null;
            return { id: s, claimSetId: s.slice(0, i), code: s.slice(i + 1) };
        }), 'tags.resolve'),
    };
    const ct = impl.contacts || {};
    const fillable = ['firstName', 'lastName', 'displayName', 'company', 'locale', 'timezone'];
    sl.contacts = {
        upsert: gated('contacts', 'write', ct.upsert ? ct.upsert.bind(ct) : (async (d = {}) => {
            const email = d.email ? String(d.email).trim().toLowerCase() : undefined;
            const phone = d.phone ? String(d.phone).replace(/[^\d+]/g, '') : undefined;
            if (!email && !phone)
                throw Object.assign(new Error('contacts.upsert: an email or phone is required'), { code: 'CONTACT_IDENTITY_REQUIRED' });
            const found = mem.contacts.find((c) => (email && c.email === email) || (phone && c.phone === phone));
            if (found) {
                for (const k of fillable)
                    if (d[k] && !found[k])
                        found[k] = d[k];
                found.customFields = Object.assign(Object.assign({}, (d.customFields || {})), (found.customFields || {}));
                return { contactId: found.contactId, created: false };
            }
            const contactId = `contact-${mem.contacts.length + 1}`;
            mem.contacts.push(Object.assign(Object.assign({}, d), { email, phone, contactId }));
            return { contactId, created: true };
        }), 'contacts.upsert'),
        forCaller: gated('contacts', 'write', ct.forCaller ? ct.forCaller.bind(ct) : (async () => (opts.caller && opts.caller.userId ? { id: `contact-of-${opts.caller.userId}`, contactId: `contact-of-${opts.caller.userId}`, email: null, phone: null, firstName: null, lastName: null, displayName: null, tags: [], customFields: {} } : null)), 'contacts.forCaller'),
    };
    const it = impl.interactions || {};
    sl.interactions = {
        record: gated('interactions', 'write', it.record ? it.record.bind(it) : (async (event = {}) => {
            if (!event.interactionId || (opts.knownInteractionTypes && !opts.knownInteractionTypes.includes(event.interactionId))) {
                throw Object.assign(new Error(`"${event.interactionId}" is not an interaction type of this app`), { code: 'INTERACTION_TYPE_NOT_FOUND' });
            }
            const eventId = `event-${mem.interactions.length + 1}`;
            mem.interactions.push(Object.assign(Object.assign({}, event), { eventId, userId: (opts.caller && opts.caller.userId) || null }));
            return { eventId };
        }), 'interactions.record'),
    };
    sl.app = (appId) => {
        const other = (impl.app && impl.app(appId)) || {};
        const od = other.data || {};
        return {
            data: {
                get: gated('data', 'read', od.get ? od.get.bind(od) : (async () => null), 'app.get'),
                getData: gated('data', 'read', od.getData ? od.getData.bind(od) : (async () => []), 'app.getData'),
            },
        };
    };
    // Bookings — an injected impl, else the in-memory engine (same rules as the platform).
    if (!mem.bookings)
        mem.bookings = createBookingsMemory(); // a memory made before bookings existed
    const callerContactId = (_b = (_a = opts.caller) === null || _a === void 0 ? void 0 : _a.contactId) !== null && _b !== void 0 ? _b : (((_c = opts.caller) === null || _c === void 0 ? void 0 : _c.userId) ? `contact-of-${opts.caller.userId}` : null);
    // Messages: the server's checks and answers (prove server/services/functions/messages.js), nothing sent.
    sl.messages = {
        send: gated('messages', 'write', async (input) => {
            var _a;
            const i = input && typeof input === 'object' ? input : {};
            const bad = (message) => Object.assign(new Error(message), { code: 'BAD_REQUEST', status: 400 });
            const text = (v) => typeof v === 'string' && !!v.trim();
            if (text(i.templateId) === (i.message != null))
                throw bad('Give either templateId or message: { subject, body }');
            if (i.message != null && !text(i.message.body))
                throw bad('message.body is required');
            const channel = (_a = i.channel) !== null && _a !== void 0 ? _a : 'preferred';
            if (!['preferred', 'email', 'sms', 'whatsapp', 'push', 'wallet'].includes(channel))
                throw bad('channel must be one of preferred, email, sms, whatsapp, push, wallet');
            if (i.about != null && !(text(i.about.type) && text(i.about.id)))
                throw bad('about needs a type and an id');
            if (i.replies != null) {
                if (i.replies !== 'app')
                    throw bad("replies takes 'app': what they write back comes to this app");
                if (!allowsSl(parsed, 'replies', 'read'))
                    throw new CapabilityError('sl:replies:read');
                if (!i.about)
                    throw bad("replies: 'app' needs about: { type, id }, so a reply says what it answers");
                if (i.about.appId != null && i.about.appId !== (opts.appId || 'test-app'))
                    throw bad("replies: 'app' needs about to be one of this app's own records");
            }
            if (i.to !== 'caller' && !text(i.contactId))
                throw bad("Say who to message: contactId, or to: 'caller'");
            const contactId = i.to === 'caller' ? callerContactId : i.contactId.trim();
            if (!contactId)
                return { ok: false, reason: 'no_contact' };
            if (impl.messages && impl.messages.send)
                return impl.messages.send(i);
            const sent = channel === 'preferred' ? 'email' : channel;
            const messageId = `message-${mem.messages.length + 1}`;
            mem.messages.push(Object.assign(Object.assign({}, i), { messageId, contactId, channel: sent }));
            return Object.assign({ ok: true, channel: sent, messageId }, (i.replies ? { repliesTo: ['email', 'sms', 'whatsapp'].includes(sent) ? 'app' : null } : {}));
        }, 'messages.send'),
    };
    const bk = impl.bookings || bookingsMemoryImpl(mem.bookings, { contactId: callerContactId, userId: (_e = (_d = opts.caller) === null || _d === void 0 ? void 0 : _d.userId) !== null && _e !== void 0 ? _e : null });
    const bkFn = (obj, name) => (obj && typeof obj[name] === 'function' ? obj[name].bind(obj) : undefined);
    const BOOKING_READS = new Set(['get', 'query', 'mine', 'freebusy', 'door', 'tickets']);
    sl.bookings = {};
    for (const m of ['create', 'get', 'query', 'mine', 'update', 'confirm', 'cancel', 'move', 'extendHold', 'complete', 'noShow', 'reopen', 'freebusy', 'message', 'checkout', 'refund', 'door', 'arrivals', 'tickets']) {
        sl.bookings[m] = gated('bookings', BOOKING_READS.has(m) ? 'read' : 'write', bkFn(bk, m), `bookings.${m}`);
    }
    // In memory only (no Stripe): the payment for a checkout arrives, as Stripe's webhook would make it.
    if (!impl.bookings)
        sl.bookings.payWith = bkFn(bk, 'payWith');
    sl.bookings.slots = {};
    for (const m of ['create', 'createMany', 'get', 'query', 'update', 'delete']) {
        sl.bookings.slots[m] = gated('bookings', m === 'get' || m === 'query' ? 'read' : 'write', bkFn(bk.slots, m), `bookings.slots.${m}`);
    }
    sl.bookings.blocks = {};
    for (const m of ['create', 'query', 'delete']) {
        sl.bookings.blocks[m] = gated('bookings', m === 'query' ? 'read' : 'write', bkFn(bk.blocks, m), `bookings.blocks.${m}`);
    }
    // Work orders, stock, bills of materials, made-from: capability + collection authority, as in production.
    const OPERATIONS = {
        workOrders: { resource: 'workorders', reads: ['get', 'list'], writes: ['create', 'update', 'setStatus', 'remove', 'startStage', 'progress', 'completeStage', 'skipStage', 'reopenStage', 'planStage', 'setStages'] },
        stock: { resource: 'stock', reads: ['lines', 'totals', 'where', 'position', 'short', 'movements', 'minimums', 'low'], writes: ['setMinimums', 'receive', 'produce', 'consume', 'move', 'allocate', 'release', 'hold', 'unhold', 'adjust'] },
        boms: { resource: 'boms', reads: ['current', 'versions', 'whereUsed', 'explode'], writes: ['set', 'end'] },
        madeFrom: { resource: 'madefrom', reads: ['of', 'usedIn', 'trace'], writes: ['record', 'end'] },
    };
    const triggerType = (def.trigger && def.trigger.type) || 'http';
    const hasCollectionAuthority = triggerType !== 'http' || def.authority === 'collection';
    const needAuthority = () => {
        if (!hasCollectionAuthority)
            throw Object.assign(new Error('This needs collection authority: declare the function with authority "collection"'), { code: 'NEEDS_COLLECTION_AUTHORITY', status: 403 });
    };
    for (const [group, g] of Object.entries(OPERATIONS)) {
        sl[group] = {};
        const given = impl[group] || {};
        for (const m of [...g.reads, ...g.writes]) {
            const op = g.reads.includes(m) ? 'read' : 'write';
            sl[group][m] = async (...args) => {
                if (!allowsSl(parsed, g.resource, op))
                    throw new CapabilityError(`sl:${g.resource}:${op}`);
                needAuthority();
                return typeof given[m] === 'function' ? given[m](...args) : stub(`${group}.${m}`, args);
            };
        }
    }
    // Companies: capability + collection authority, as in production. No delete or merge from a function.
    {
        const given = impl.companies || {};
        const co = (path, op, fn) => async (...args) => {
            if (!allowsSl(parsed, 'companies', op))
                throw new CapabilityError(`sl:companies:${op}`);
            needAuthority();
            return typeof fn === 'function' ? fn(...args) : stub(`companies.${path}`, args);
        };
        sl.companies = { contacts: {} };
        for (const m of ['list', 'get', 'byDomain', 'forContact'])
            sl.companies[m] = co(m, 'read', given[m]);
        for (const m of ['create', 'update'])
            sl.companies[m] = co(m, 'write', given[m]);
        const people = given.contacts || {};
        sl.companies.contacts.list = co('contacts.list', 'read', people.list);
        for (const m of ['add', 'update', 'remove'])
            sl.companies.contacts[m] = co(`contacts.${m}`, 'write', people[m]);
    }
    sl.operations = {
        // Each step must be a write this function may make; with no impl, the steps run one by one through
        // the methods above (so your stand-ins are called), without the all-or-nothing the platform gives.
        transaction: async (steps) => {
            if (!Array.isArray(steps) || !steps.length)
                throw Object.assign(new Error('A transaction needs at least one step'), { code: 'INVALID_INPUT' });
            for (const st of steps) {
                const [group, m] = String((st && st.op) || '').split('.');
                const g = OPERATIONS[group];
                if (!g || ![...g.reads, ...g.writes].includes(m))
                    throw Object.assign(new Error(`There is no "${st && st.op}"`), { code: 'UNKNOWN_OP' });
                if (g.reads.includes(m))
                    throw Object.assign(new Error(`${st.op} only reads. Do reads outside the transaction`), { code: 'INVALID_INPUT' });
                if (!allowsSl(parsed, g.resource, 'write'))
                    throw new CapabilityError(`sl:${g.resource}:write`);
            }
            needAuthority();
            const own = impl.operations && impl.operations.transaction;
            if (typeof own === 'function')
                return own(steps);
            const results = [];
            for (const st of steps) {
                const [group, m] = st.op.split('.');
                results.push(await sl[group][m](...(st.args || [])));
            }
            return { results };
        },
    };
    // People and conversations: the permission each call asks for, as the platform's own table has it. Every
    // call needs collection authority but those of the groups and names listed under `anyAuthority`.
    const PEOPLE = {
        contacts: { get: 'allcontacts:read', list: 'allcontacts:read', search: 'allcontacts:read', lookup: 'allcontacts:read', query: 'allcontacts:read', queryFields: 'allcontacts:read', create: 'allcontacts:write', update: 'allcontacts:write', remove: 'allcontacts:write' },
        companies: { query: 'companies:read', queryFields: 'companies:read', suggestions: 'allcontacts:read' },
        userGroups: { list: 'usergroups:read', get: 'usergroups:read', ofUser: 'usergroups:read', history: 'usergroups:read', addMember: 'usergroups:write', removeMember: 'usergroups:write' },
        comms: { preferences: 'consent:read', channels: 'consent:read' },
        team: { notify: 'team:write' },
        cases: { get: 'cases:read', query: 'cases:read', entries: 'cases:read', aggregate: 'cases:read', summary: 'cases:read', create: 'cases:write', update: 'cases:write', addEntry: 'cases:write', erase: 'cases:erase' },
        threads: { get: 'threads:read', list: 'threads:read', query: 'threads:read', queryFields: 'threads:read', aggregate: 'threads:read', create: 'threads:write', update: 'threads:write', reply: 'threads:write', removeReply: 'threads:write', remove: 'threads:write' },
        conversations: { query: 'conversations:read', queryFields: 'conversations:read', about: 'conversations:read' },
        replies: { get: 'replies:read', list: 'replies:read', file: 'replies:read' },
        files: { get: 'files:read', read: 'files:read', link: 'files:read', list: 'files:read', create: 'files:write', fetch: 'files:write', extract: 'files:write', keep: 'files:write', remove: 'files:write' },
    };
    const anyAuthority = (group, m) => group === 'team' || group === 'files' || (group === 'threads' && ['get', 'list', 'create', 'update', 'reply', 'removeReply'].includes(m));
    const mayUse = (capability) => {
        const [resource, op] = capability.split(':');
        if (!allowsSl(parsed, resource, op))
            throw new CapabilityError(`sl:${capability}`);
    };
    // A query that brings in a linked thing (`expand`) needs the permission to read that thing.
    const EXPANDS = { contact: 'allcontacts:read', company: 'companies:read', product: 'products:read' };
    for (const [group, calls] of Object.entries(PEOPLE)) {
        const given = impl[group] || {};
        sl[group] = sl[group] || {};
        for (const [m, capability] of Object.entries(calls)) {
            sl[group][m] = async (...args) => {
                mayUse(capability);
                if (group === 'replies' && m === 'file')
                    mayUse('files:write');
                if (!anyAuthority(group, m))
                    needAuthority();
                if (m === 'query' && args[0] && args[0].expand) {
                    const names = Array.isArray(args[0].expand) ? args[0].expand : Object.keys(args[0].expand);
                    for (const name of names)
                        if (EXPANDS[name])
                            mayUse(EXPANDS[name]);
                }
                if (typeof given[m] === 'function')
                    return given[m](...args);
                return group === 'team' ? { ok: true, sent: 1 } : stub(`${group}.${m}`, args);
            };
        }
    }
    // Shared files: what the caller may open needs no collection authority; the business's shares do.
    {
        const given = (impl.assets && impl.assets.shares) || {};
        const own = ['mine', 'open', 'download'];
        const shares = {};
        for (const m of [...own, 'list', 'get', 'create', 'update', 'revoke']) {
            shares[m] = async (...args) => {
                mayUse(`assetshares:${['create', 'update', 'revoke'].includes(m) ? 'write' : 'read'}`);
                if (!own.includes(m))
                    needAuthority();
                return typeof given[m] === 'function' ? given[m](...args) : stub(`assets.shares.${m}`, args);
            };
        }
        sl.assets = Object.assign(Object.assign({}, (sl.assets || {})), { shares });
    }
    const secretsMap = opts.secrets || {};
    const baseFetch = opts.fetch || (typeof fetch !== 'undefined' ? fetch : undefined);
    const via = (def.trigger && def.trigger.type) || 'http';
    const caller = opts.caller || {};
    return {
        collectionId: opts.collectionId || 'test-collection',
        appId: opts.appId || 'test-app',
        sl,
        secrets: {
            async get(ref) {
                if (!parsed.secrets.has(ref))
                    throw new CapabilityError(`secrets:${ref}`);
                return Object.prototype.hasOwnProperty.call(secretsMap, ref) ? secretsMap[ref] : null;
            },
            // App-scoped read — in tests it resolves from the same provided secrets map.
            async app(ref) {
                if (!parsed.secrets.has(ref))
                    throw new CapabilityError(`secrets:${ref}`);
                return Object.prototype.hasOwnProperty.call(secretsMap, ref) ? secretsMap[ref] : null;
            },
        },
        caller: {
            userId: (_f = caller.userId) !== null && _f !== void 0 ? _f : null,
            anonymous: (_g = caller.anonymous) !== null && _g !== void 0 ? _g : !caller.userId,
            origin: (_h = caller.origin) !== null && _h !== void 0 ? _h : null,
            ip: (_j = caller.ip) !== null && _j !== void 0 ? _j : null,
            via,
            userGroups: Object.freeze([...(caller.userGroups || [])]),
        },
        fetch: (async (input, init) => {
            let host = '';
            try {
                host = new URL(typeof input === 'string' ? input : input.url).host;
            }
            catch ( /* bad URL → denied */_a) { /* bad URL → denied */ }
            const allowed = parsed.networkAll || (!!host && parsed.networkHosts.has(host.toLowerCase()));
            if (!allowed)
                throw new CapabilityError(host ? `network:${host}` : 'network');
            if (!baseFetch)
                throw new Error('fetch is not available in this environment; pass opts.fetch');
            return baseFetch(input, init);
        }),
        log: (message, data) => {
            logs.push(Object.assign({ at: new Date().toISOString(), message: String(message) }, (data ? { data } : {})));
        },
        inputs: Object.freeze(Object.assign({}, (opts.inputs || {}))),
        logs,
        memory: mem,
    };
}
