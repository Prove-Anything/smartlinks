import type { ListOptions } from './list.js';
/** `broadcasts.admin.list` options: the app that owns them, plus `limit` and `cursor`. */
export interface BroadcastListOptions extends ListOptions {
    appId?: string;
}
/**
 * Broadcast channels, and the channels a contact's consent is kept for. WhatsApp goes to the contact's phone
 * number, as SMS does. Wallet is not one: wallet passes are messaged one-to-one (`comms.send` with
 * `channel: 'wallet'`).
 */
export type BroadcastChannel = 'email' | 'push' | 'sms' | 'whatsapp';
export interface BroadcastRecord {
    id: string;
    collectionId: string;
    appId: string;
    templateId?: string | null;
    segmentId?: string | null;
    status?: string | null;
    scheduledAt?: string | null;
    sentAt?: string | null;
    data?: {
        display?: {
            title?: string;
            description?: string;
            icon?: string;
            color?: string;
        };
        broadcastType?: string;
        /** Required topic key for consent enforcement (e.g. newsletter, marketing, critical) */
        topic: string;
        /** Required topic key for consent enforcement (e.g. newsletter, marketing, critical) */
        templateParams?: Record<string, unknown>;
        /** Per-channel enablement/priority and optional template overrides */
        channelSettings?: {
            mode?: 'preferred' | 'channels' | 'all';
            channels?: Array<{
                channel: BroadcastChannel;
                enabled?: boolean;
                priority?: number;
            }>;
        };
        /** Files on every email of the broadcast (at most 5, 10 MB in all): uploaded assets only. */
        attach?: Array<{
            asset: string;
        }>;
        [key: string]: unknown;
    };
    createdAt: string;
}
export interface BroadcastPreviewInput {
    contactId?: string;
    email?: string;
    phone?: string;
    props?: Record<string, any>;
    channelOverride?: BroadcastChannel;
    hydrate?: boolean;
    include?: {
        product?: boolean;
        proof?: boolean;
        user?: boolean;
        [k: string]: boolean | undefined;
    };
}
/**
 * What `broadcasts.admin.preview` answers: the message as that contact would get it. `channel` is the one the
 * API chose for them (their consent, what they can be reached on, the broadcast's own order), or the
 * `channelOverride` you passed.
 */
export type BroadcastPreviewResult = {
    ok: true;
    channel: 'email';
    html: string;
    subject?: string;
    templateId?: string;
} | {
    ok: true;
    channel: 'push';
    payload: any;
    subject?: string;
} | {
    ok: true;
    channel: 'sms';
    body: string;
} | {
    ok: true;
    channel: 'whatsapp';
    body: string;
};
export interface BroadcastSendTestResult {
    ok: boolean;
    id?: string;
    channel?: BroadcastChannel;
}
export interface BroadcastSendManualInput {
    limit?: number;
    offset?: number;
    dryRun?: boolean;
    sharedContext?: Record<string, any>;
}
export interface BroadcastSendManualResult {
    ok: boolean;
    counts: {
        sent: number;
        failed: number;
        skipped: number;
    };
    page: {
        limit: number;
        offset: number;
        total: number;
    };
    results: Array<{
        contactId: string;
        status: 'sent' | 'failed' | 'skipped' | 'dry_run';
        id?: string;
        error?: string;
        message?: string;
    }>;
}
export interface BroadcastSendInput {
    /**
     * When to send: an ISO date-time, at most a year ahead. Left out, `null` or in the past: it is sent now.
     * Sending again while one is waiting replaces it.
     */
    scheduledAt?: string | null;
    pageSize?: number;
    maxPages?: number;
    sharedContext?: Record<string, any>;
    channel?: BroadcastChannel;
    hydrate?: boolean;
    include?: {
        product?: boolean;
        proof?: boolean;
        user?: boolean;
        [k: string]: boolean | undefined;
    };
}
/** What `broadcasts.admin.send` answers: the send is queued, now or for `scheduledAt`. */
export interface BroadcastSendResult {
    ok: true;
    enqueued: true;
    /** This send's own id: each send of a broadcast is a new run. */
    runId: string;
    /** `scheduled` when it waits for `scheduledAt`, else `sending`. */
    status: 'scheduled' | 'sending';
    /** When it goes out, or `null` when it is being sent now. */
    scheduledAt: string | null;
}
export interface BroadcastAppendEventInput {
    broadcastId: string;
    contactId?: string;
    channel?: BroadcastChannel;
    templateId?: string;
    eventType: string;
    outcome?: 'success' | 'failed';
    failureReason?: string;
    metadata?: Record<string, any>;
}
export interface BroadcastAppendBulkInput {
    ids: string[];
    idField?: string;
    params: Record<string, any>;
}
