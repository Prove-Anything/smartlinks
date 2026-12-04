// src/dataChanged.ts
// DATA CHANGED — the host tells an embedded app that records changed behind its back: the assistant
// applied a change, another app saved, another person edited. One message:
//   host → app   { type: 'smartlinks:data-changed', collectionId?, changes?: DataChange[], source? }
// The SDK in the app's frame forgets the reads it kept for those records, then calls the app's
// listeners so the open screen can read again. Ids only, never data: the app re-reads through the
// normal API. See docs/data-changed.md.
//
// This file must not import ./http (http starts the listener): the cache is handed in.
export const DATA_CHANGED = 'smartlinks:data-changed';
const FIELDS = ['id', 'productId', 'proofId', 'appId', 'recordType', 'status'];
let forget = null;
let listening = false;
const handlers = new Set();
function inIframe() {
    return typeof window !== 'undefined' && !!window.parent && window.parent !== window;
}
function clean(list) {
    if (!Array.isArray(list))
        return [];
    const out = [];
    for (const raw of list) {
        if (!raw || typeof raw !== 'object')
            continue;
        const o = raw;
        if (typeof o.type !== 'string' || !o.type)
            continue;
        const c = { type: o.type };
        for (const k of FIELDS)
            if (typeof o[k] === 'string' && o[k])
                c[k] = o[k];
        out.push(c);
    }
    return out;
}
/** Does `change` match every field given in `what`? */
function matches(change, what) {
    if (what.type && change.type !== what.type)
        return false;
    for (const k of FIELDS) {
        if (k === 'status')
            continue;
        // A change that doesn't name the field leaves it open: "a product changed" touches every product.
        if (what[k] != null && change[k] != null && change[k] !== what[k])
            return false;
    }
    return true;
}
/** The event an app's listener gets, from a raw message. Null when the message isn't one of ours. */
export function toDataChangedEvent(data) {
    if (!data || typeof data !== 'object')
        return null;
    const d = data;
    if (d.type !== DATA_CHANGED)
        return null;
    const changes = clean(d.changes);
    return Object.assign(Object.assign(Object.assign(Object.assign({}, (typeof d.collectionId === 'string' && d.collectionId ? { collectionId: d.collectionId } : {})), { changes }), (typeof d.source === 'string' && d.source ? { source: d.source } : {})), { touches: (what) => changes.length === 0 || changes.some((c) => matches(c, what || {})) });
}
/**
 * Forget the reads the SDK kept for what changed. Products and proofs have known addresses; anything
 * else, or "something changed", clears everything kept for the collection (everything, with no collection).
 */
function forgetKept(e) {
    if (!forget)
        return;
    const cid = e.collectionId ? `/collection/${encodeURIComponent(e.collectionId)}` : '';
    const known = e.changes.length > 0 && e.changes.every((c) => c.type === 'product' || c.type === 'proof');
    try {
        if (!known) {
            forget(cid || undefined);
            return;
        }
        // One product, its lists, and the proofs under it all live below these.
        forget(`${cid}/product`);
        if (e.changes.some((c) => c.type === 'proof'))
            forget(`${cid}/proof`);
    }
    catch (_a) {
        /* a cache that can't be cleared must not stop the app hearing about the change */
    }
}
function onMessage(ev) {
    if (ev.source !== window.parent)
        return;
    const e = toDataChangedEvent(ev.data);
    if (!e)
        return;
    forgetKept(e);
    for (const h of [...handlers]) {
        try {
            h(e);
        }
        catch ( /* one listener failing must not stop the others */_a) { /* one listener failing must not stop the others */ }
    }
}
/**
 * Start listening for the host's message (once, and only inside a frame). `initializeApi` calls this
 * with the cache's own forget, so kept reads are dropped even in an app that never calls
 * `onDataChanged`.
 */
export function watchDataChanged(forgetFn) {
    if (forgetFn)
        forget = forgetFn;
    if (listening || !inIframe())
        return;
    listening = true;
    window.addEventListener('message', onMessage);
}
/**
 * Hear when the host says records changed behind this page's back (the assistant applied a change,
 * another app saved). By the time the listener runs, the SDK has already forgotten the reads it kept
 * for them: read again and show what comes back. Only messages from the parent window are taken.
 * Returns a function that stops listening. Does nothing outside a frame.
 *
 * A form the person has started typing in should not be overwritten: re-fill it only when it is
 * untouched, otherwise say the record was changed elsewhere and offer the new version.
 *
 * @example
 *   // React Query: re-read the open product and the list
 *   useEffect(() => SL.onDataChanged((e) => {
 *     if (e.collectionId && e.collectionId !== collectionId) return
 *     if (e.touches({ type: 'product' })) queryClient.invalidateQueries({ queryKey: ['products'] })
 *     if (e.touches({ type: 'product', id: productId })) queryClient.invalidateQueries({ queryKey: ['product', collectionId, productId] })
 *   }), [collectionId, productId])
 */
export function onDataChanged(handler) {
    if (typeof handler !== 'function' || !inIframe())
        return () => { };
    watchDataChanged();
    handlers.add(handler);
    return () => { handlers.delete(handler); };
}
/**
 * Host side: tell an embedded app that records changed. Send it after a change the app did not make
 * itself: an assistant's change set applied or undone, a save in another app, a change heard on the
 * realtime feed. Leave `changes` out when you can't say what changed.
 *
 * @example
 *   SL.postDataChanged(iframe.contentWindow, { collectionId, changes: [{ type: 'product', id }], source: 'assistant' })
 */
export function postDataChanged(target, message = {}, targetOrigin = '*') {
    if (!target)
        return;
    try {
        target.postMessage(Object.assign(Object.assign(Object.assign({ type: DATA_CHANGED }, (message.collectionId ? { collectionId: message.collectionId } : {})), { changes: clean(message.changes) }), (message.source ? { source: message.source } : {})), targetOrigin);
    }
    catch (_a) {
        /* ignore */
    }
}
/** Tests only: forget every listener and the cache hand-over, and stop listening. */
export function _resetDataChanged() {
    handlers.clear();
    forget = null;
    if (listening && typeof window !== 'undefined') {
        try {
            window.removeEventListener('message', onMessage);
        }
        catch ( /* ignore */_a) { /* ignore */ }
    }
    listening = false;
}
