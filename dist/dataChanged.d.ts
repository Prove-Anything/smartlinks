/** One thing that changed. The same words as a realtime change (`RealtimeChangeEvent`). */
export interface DataChange {
    /** 'product' | 'proof' | 'asset' | 'record' | 'contact' | 'collection' | 'settings' | 'appConfig' | … */
    type: string;
    id?: string;
    productId?: string;
    proofId?: string;
    appId?: string;
    recordType?: string;
    /** 'created' | 'updated' | 'deleted', when the host knows. */
    status?: string;
}
/** What the host sends (and what `postDataChanged` takes). */
export interface DataChangedMessage {
    collectionId?: string;
    /** What changed. Leave out (or empty) when the host can't say: "something in this collection changed". */
    changes?: DataChange[];
    /** Who made the change, when the host knows: 'assistant' | 'app' | 'person' | … */
    source?: string;
}
/** What an app's listener is given. */
export interface DataChangedEvent {
    collectionId?: string;
    /** What changed. Empty means the host couldn't say: treat everything you show as possibly changed. */
    changes: DataChange[];
    source?: string;
    /**
     * Does this event say (or leave open) that this thing changed? True when a change matches every field
     * given, and always true when the host couldn't say what changed.
     *
     * @example if (e.touches({ type: 'product', id: productId })) refetch()
     */
    touches(what: Partial<DataChange>): boolean;
}
export declare const DATA_CHANGED = "smartlinks:data-changed";
type Forget = (pathPart?: string) => void;
/** The event an app's listener gets, from a raw message. Null when the message isn't one of ours. */
export declare function toDataChangedEvent(data: unknown): DataChangedEvent | null;
/**
 * Start listening for the host's message (once, and only inside a frame). `initializeApi` calls this
 * with the cache's own forget, so kept reads are dropped even in an app that never calls
 * `onDataChanged`.
 */
export declare function watchDataChanged(forgetFn?: Forget): void;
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
export declare function onDataChanged(handler: (e: DataChangedEvent) => void): () => void;
/**
 * Host side: tell an embedded app that records changed. Send it after a change the app did not make
 * itself: an assistant's change set applied or undone, a save in another app, a change heard on the
 * realtime feed. Leave `changes` out when you can't say what changed.
 *
 * @example
 *   SL.postDataChanged(iframe.contentWindow, { collectionId, changes: [{ type: 'product', id }], source: 'assistant' })
 */
export declare function postDataChanged(target: Window | null | undefined, message?: DataChangedMessage, targetOrigin?: string): void;
/** Tests only: forget every listener and the cache hand-over, and stop listening. */
export declare function _resetDataChanged(): void;
export {};
