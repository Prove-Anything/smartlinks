// src/dataChanged.ts
// DATA CHANGED — the host tells an embedded app that records changed behind its back: the assistant
// applied a change, another app saved, another person edited. One message:
//   host → app   { type: 'smartlinks:data-changed', collectionId?, changes?: DataChange[], source? }
// The SDK in the app's frame forgets the reads it kept for those records, then calls the app's
// listeners so the open screen can read again. Ids only, never data: the app re-reads through the
// normal API. See docs/data-changed.md.
//
// This file must not import ./http (http starts the listener): the cache is handed in.

/** One thing that changed. The same words as a realtime change (`RealtimeChangeEvent`). */
export interface DataChange {
  /** 'product' | 'proof' | 'asset' | 'record' | 'contact' | 'collection' | 'settings' | 'appConfig' | … */
  type: string
  id?: string
  productId?: string
  proofId?: string
  appId?: string
  recordType?: string
  /** 'created' | 'updated' | 'deleted', when the host knows. */
  status?: string
}

/** What the host sends (and what `postDataChanged` takes). */
export interface DataChangedMessage {
  collectionId?: string
  /** What changed. Leave out (or empty) when the host can't say: "something in this collection changed". */
  changes?: DataChange[]
  /** Who made the change, when the host knows: 'assistant' | 'app' | 'person' | … */
  source?: string
}

/** What an app's listener is given. */
export interface DataChangedEvent {
  collectionId?: string
  /** What changed. Empty means the host couldn't say: treat everything you show as possibly changed. */
  changes: DataChange[]
  source?: string
  /**
   * Does this event say (or leave open) that this thing changed? True when a change matches every field
   * given, and always true when the host couldn't say what changed.
   *
   * @example if (e.touches({ type: 'product', id: productId })) refetch()
   */
  touches(what: Partial<DataChange>): boolean
}

export const DATA_CHANGED = 'smartlinks:data-changed'

const FIELDS = ['id', 'productId', 'proofId', 'appId', 'recordType', 'status'] as const

type Forget = (pathPart?: string) => void

let forget: Forget | null = null
let listening = false
const handlers = new Set<(e: DataChangedEvent) => void>()

function inIframe(): boolean {
  return typeof window !== 'undefined' && !!window.parent && window.parent !== window
}

function clean(list: unknown): DataChange[] {
  if (!Array.isArray(list)) return []
  const out: DataChange[] = []
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue
    const o = raw as Record<string, unknown>
    if (typeof o.type !== 'string' || !o.type) continue
    const c: DataChange = { type: o.type }
    for (const k of FIELDS) if (typeof o[k] === 'string' && o[k]) c[k] = o[k] as string
    out.push(c)
  }
  return out
}

/** Does `change` match every field given in `what`? */
function matches(change: DataChange, what: Partial<DataChange>): boolean {
  if (what.type && change.type !== what.type) return false
  for (const k of FIELDS) {
    if (k === 'status') continue
    // A change that doesn't name the field leaves it open: "a product changed" touches every product.
    if (what[k] != null && change[k] != null && change[k] !== what[k]) return false
  }
  return true
}

/** The event an app's listener gets, from a raw message. Null when the message isn't one of ours. */
export function toDataChangedEvent(data: unknown): DataChangedEvent | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  if (d.type !== DATA_CHANGED) return null
  const changes = clean(d.changes)
  return {
    ...(typeof d.collectionId === 'string' && d.collectionId ? { collectionId: d.collectionId } : {}),
    changes,
    ...(typeof d.source === 'string' && d.source ? { source: d.source } : {}),
    touches: (what) => changes.length === 0 || changes.some((c) => matches(c, what || {})),
  }
}

/**
 * Forget the reads the SDK kept for what changed. Products and proofs have known addresses; anything
 * else, or "something changed", clears everything kept for the collection (everything, with no collection).
 */
function forgetKept(e: DataChangedEvent): void {
  if (!forget) return
  const cid = e.collectionId ? `/collection/${encodeURIComponent(e.collectionId)}` : ''
  const known = e.changes.length > 0 && e.changes.every((c) => c.type === 'product' || c.type === 'proof')
  try {
    if (!known) {
      forget(cid || undefined)
      return
    }
    // One product, its lists, and the proofs under it all live below these.
    forget(`${cid}/product`)
    if (e.changes.some((c) => c.type === 'proof')) forget(`${cid}/proof`)
  } catch {
    /* a cache that can't be cleared must not stop the app hearing about the change */
  }
}

function onMessage(ev: MessageEvent): void {
  if (ev.source !== window.parent) return
  const e = toDataChangedEvent(ev.data)
  if (!e) return
  forgetKept(e)
  for (const h of [...handlers]) {
    try { h(e) } catch { /* one listener failing must not stop the others */ }
  }
}

/**
 * Start listening for the host's message (once, and only inside a frame). `initializeApi` calls this
 * with the cache's own forget, so kept reads are dropped even in an app that never calls
 * `onDataChanged`.
 */
export function watchDataChanged(forgetFn?: Forget): void {
  if (forgetFn) forget = forgetFn
  if (listening || !inIframe()) return
  listening = true
  window.addEventListener('message', onMessage)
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
export function onDataChanged(handler: (e: DataChangedEvent) => void): () => void {
  if (typeof handler !== 'function' || !inIframe()) return () => {}
  watchDataChanged()
  handlers.add(handler)
  return () => { handlers.delete(handler) }
}

/**
 * Host side: tell an embedded app that records changed. Send it after a change the app did not make
 * itself: an assistant's change set applied or undone, a save in another app, a change heard on the
 * realtime feed. Leave `changes` out when you can't say what changed.
 *
 * @example
 *   SL.postDataChanged(iframe.contentWindow, { collectionId, changes: [{ type: 'product', id }], source: 'assistant' })
 */
export function postDataChanged(target: Window | null | undefined, message: DataChangedMessage = {}, targetOrigin = '*'): void {
  if (!target) return
  try {
    target.postMessage({
      type: DATA_CHANGED,
      ...(message.collectionId ? { collectionId: message.collectionId } : {}),
      changes: clean(message.changes),
      ...(message.source ? { source: message.source } : {}),
    }, targetOrigin)
  } catch {
    /* ignore */
  }
}

/** Tests only: forget every listener and the cache hand-over, and stop listening. */
export function _resetDataChanged(): void {
  handlers.clear()
  forget = null
  if (listening && typeof window !== 'undefined') {
    try { window.removeEventListener('message', onMessage) } catch { /* ignore */ }
  }
  listening = false
}
