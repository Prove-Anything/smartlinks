export interface ListBroadcastsQuery {
    limit?: number;
    offset?: number;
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
export interface BroadcastList {
    items: BroadcastRecord[];
    limit: number;
    offset: number;
}
export interface BroadcastRecipientsResponse {
    items: import('./comms.js').Recipient[];
    total: number;
    limit: number;
    offset: number;
    note?: string;
}
export interface BroadcastPreviewRequest {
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
 * What `broadcasts.preview` answers: the message as that contact would get it. `channel` is the one the API
 * chose for them (their consent, what they can be reached on, the broadcast's own order), or the
 * `channelOverride` you passed.
 */
export type BroadcastPreviewResponse = {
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
export interface BroadcastSendTestRequest {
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
export interface BroadcastSendTestResponse {
    ok: boolean;
    id?: string;
    channel?: BroadcastChannel;
}
export interface BroadcastSendManualRequest {
    limit?: number;
    offset?: number;
    dryRun?: boolean;
    sharedContext?: Record<string, any>;
}
export interface BroadcastSendManualResponse {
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
export interface BroadcastSendRequest {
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
export interface BroadcastAppendEventBody {
    broadcastId: string;
    contactId?: string;
    channel?: BroadcastChannel;
    templateId?: string;
    eventType: string;
    outcome?: 'success' | 'failed';
    failureReason?: string;
    metadata?: Record<string, any>;
}
export interface BroadcastAppendBulkBody {
    ids: string[];
    idField?: string;
    params: Record<string, any>;
}
