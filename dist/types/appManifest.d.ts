/// <reference types="node" />
/// <reference types="node" />
import type { AppRole } from './roles.js';
import type { Collection } from './collection.js';
import type { Product } from './product.js';
import type { Proof } from './proof.js';
import type { AssetAccess, AdminAssetLink } from './asset.js';
import type { AppDataDeclaration, AppHeadlessDeclaration } from './headless.js';
import type { RealtimeChannelDeclaration } from './realtime.js';
import type { AppManifestAdminCards, MenuMarkDeclaration } from './adminCards.js';
import type { AppManifestConversations, PersonPanelDeclaration } from './conversationExtensions.js';
import type { PaginatedResult } from './appObjects.js';
import type { TypedMessage, AboutTarget, EmailAttachmentSpec } from './comms.js';
import type { WorkOrdersApi, StockApi, BomsApi, MadeFromApi, OperationsApi } from './operations.js';
import type { CompaniesApi } from './companies.js';
import type { ServerFunctionQueries } from './reportAnswer.js';
import type { ServerFunctionAllContacts, ServerFunctionAssetShares, ServerFunctionCases, ServerFunctionCompanyReads, ServerFunctionComms, ServerFunctionConversations, ServerFunctionReplies, ServerFunctionTeam, ServerFunctionThreads, ServerFunctionUserGroups } from './functionCalls.js';
import type { Booking, BookingSlot, BookingAllocation, BookingInput, BookingCheckoutInput, BookingCheckoutResult, BookingUpdateInput, MoveBookingInput, BookingListFilters, SlotInput, SlotUpdateInput, SlotListFilters, BlockInput, BlockListFilters, FreeBusyOptions, FreeBusyResult, MessageBookersInput, MessageBookersResult, BookingDoorOptions, BookingDoorList, BookingArrivalsInput, BookingArrivalsResult, BookingTickets } from './bookings.js';
/**
 * A bundle (widget or container) as returned by the collection widgets endpoint.
 *
 * The server currently returns URLs only. In future it may also inline the file
 * contents when bundles are small or frequently accessed. Clients should check
 * for inline content first and fall back to loading the URL.
 *
 *   if (bundle.source) {
 *     // inline JS -- create a Blob URL or inject directly
 *   } else if (bundle.js) {
 *     // load from URL
 *   }
 */
export interface AppBundle {
    /** URL to the JavaScript file -- load if `source` is absent */
    js: string | null;
    /** URL to the CSS file -- load if `styles` is absent */
    css: string | null;
    /** Inlined JavaScript source (present when server bundles it inline) */
    source?: string;
    /** Inlined CSS styles (present when server bundles it inline) */
    styles?: string;
}
/**
 * The files section inside a widgets or containers block.
 */
export interface AppManifestFiles {
    js: {
        /** UMD bundle -- used for script-tag / dynamic loading */
        umd: string;
        /** ESM bundle -- used for native ES module loading */
        esm?: string;
    };
    /**
     * CSS file path — set to `null` (or omit) when the bundle ships no CSS.
     * Most widgets and containers use Tailwind/shadcn classes from the parent and produce no CSS file.
     * Only set to a non-null string if an actual CSS file exists in dist/;
     * a non-null value pointing to a missing file will cause a 404 in the parent portal.
     */
    css?: string | null;
}
/** A single widget component defined in the manifest */
export interface AppWidgetComponent {
    name: string;
    description?: string;
    sizes?: Array<'compact' | 'standard' | 'large' | string>;
    props?: {
        required?: string[];
        optional?: string[];
    };
    /** JSON-Schema-style settings the widget accepts */
    settings?: Record<string, any>;
    /**
     * What styling this widget honours when a host places it (Link Page, Hub…). The host shows only
     * these controls and sets the matching `--sl-widget-*` variables. Missing = layout controls only.
     * See docs/widgets.md → "Style support".
     */
    styleSupport?: WidgetStyleSupport;
    /**
     * The role this component fills, when the app provides one (listed in the manifest's
     * {@link AppManifest.provides}). A host showing `<EmbeddedWidget role="membership.join" />` picks the
     * component marked with that role. See docs/widgets.md → "Embedding by role".
     */
    role?: AppRole;
}
/** A widget's declared styling support — see {@link AppWidgetComponent.styleSupport}. */
export interface WidgetStyleSupport {
    /** Widget reads --sl-widget-accent / --sl-widget-accent-contrast for buttons, links, focus, active states. */
    accent?: boolean;
    /** Widget reads --sl-widget-text for its body text, titles and secondary text. */
    text?: boolean;
    /** Widget's titles and messages use `text-align: inherit`. */
    textAlign?: boolean;
    /**
     * 'transparent' (recommended): the widget draws no background, so the host's Background shows.
     * 'own': the widget paints its own card; the host hides Background (padding/border/radius stay).
     */
    background?: 'transparent' | 'own';
}
/** Widget bundle declaration in `app.manifest.json`. */
export interface AppManifestWidgets {
    files: AppManifestFiles;
    components: AppWidgetComponent[];
    /** Whether this app supports resolving configured widget instances by ID. */
    instanceResolution?: boolean;
    /** Query/hash parameter name used for instance resolution. Defaults to `widgetId`. */
    instanceParam?: string;
}
/** A single container component defined in the manifest */
export interface AppContainerComponent {
    name: string;
    description?: string;
    props?: {
        required?: string[];
        optional?: string[];
    };
}
/**
 * A single navigable state exposed by a SmartLinks app.
 * Used in both `app.manifest.json` (static routes) and `appConfig.linkable` (dynamic content entries).
 *
 * @example
 *   // In app.manifest.json — static routes, declared at build time
 *   { "title": "Gallery", "path": "/gallery" }
 *   { "title": "Advanced Settings", "path": "/settings", "params": { "tab": "advanced" } }
 *
 *   // In appConfig.linkable — dynamic content, synced at runtime
 *   { "title": "About Us", "params": { "pageId": "about-us" } }
 */
export interface DeepLinkEntry {
    /**
     * Stable id for this page, unique within the app (optional). Hosts and websites refer to the page
     * by it (e.g. a site embeds `{ app: 'appointments', page: 'book' }`), so a renamed `title` or a moved
     * `path` doesn't break them.
     */
    id?: string;
    /** Human-readable label shown in menus and offered to AI agents */
    title: string;
    /**
     * Hash route path within the app (optional).
     * Defaults to "/" if omitted.
     * @example "/gallery"
     */
    path?: string;
    /**
     * App-specific query params appended to the hash route URL.
     * Do NOT include platform context params (collectionId, appId, productId, etc.) —
     * those are injected by the platform automatically.
     */
    params?: Record<string, string>;
    /**
     * The params a host may supply when it opens this page (in addition to the platform's own), e.g. a
     * booking page that can start on one service: `{ optional: ['service', 'staff', 'date'] }`. `params`
     * above are the values this entry PINS; `accepts` are the ones the caller fills in.
     */
    accepts?: PublicViewOptions;
    /**
     * When `true`, this entry is also available as a dynamic data context for widgets
     * (in addition to being a navigable page / container route).
     *
     * Entries with `widget: true` appear in the widget config picker so an admin can
     * select this dataset to drive how the widget renders. The widget receives `params`
     * and decides its own presentation — no separate rendering contract is required.
     *
     * Omit (or `false`) for entries that are only meaningful as full-page navigation
     * (e.g. multi-step forms, settings pages, checkout flows).
     */
    widget?: true;
}
/**
 * Context object passed to every executor factory function.
 */
export interface ExecutorContext {
    collectionId: string;
    appId: string;
    /** Pre-initialised SmartLinks SDK — passed in to avoid duplicate instances */
    SL: any;
}
/**
 * Input passed to an executor's `getSEO()` function.
 * The server pre-fetches collection/product/proof and passes them in;
 * avoid making extra SL calls inside getSEO() to stay within the 200ms budget.
 */
export interface SEOInput {
    collectionId: string;
    appId: string;
    productId?: string;
    proofId?: string;
    SL: any;
    /** Pre-fetched collection object */
    collection?: Collection;
    /** Pre-fetched product object */
    product?: Product;
    /** Pre-fetched proof object */
    proof?: Proof;
}
/**
 * Return value from an executor's `getSEO()` function.
 * Singular fields (title, description, ogImage) use highest-priority-wins merging across apps.
 * Additive fields (jsonLd, contentSummary, topics) are merged from all apps on the page.
 */
export interface SEOResult {
    /** Page title — singular, highest `meta.seo.priority` wins */
    title?: string;
    /** Meta description — singular */
    description?: string;
    /** Open Graph image URL — singular */
    ogImage?: string;
    /** JSON-LD structured data — additive, concatenated from all apps */
    jsonLd?: Record<string, any> | Record<string, any>[];
    /** Plain text summary for AI crawlers — additive, concatenated */
    contentSummary?: string;
    /** Topic tags — additive, merged and deduplicated */
    topics?: string[];
}
/** A single section returned by an executor's `getLLMContent()` function */
export interface LLMContentSection {
    /** Section heading displayed in the rendered HTML and read by AI crawlers */
    heading: string;
    /** Markdown content */
    content: string;
    /** Sort order — lower numbers appear first (default: 100) */
    order?: number;
}
/**
 * Input passed to an executor's `getLLMContent()` function.
 * Similar to SEOInput but includes `pageSlug` for page-aware content.
 * Timeout is 500ms (longer than SEO — LLM content may fetch app config).
 */
export interface LLMContentInput {
    collectionId: string;
    appId: string;
    productId?: string;
    proofId?: string;
    SL: any;
    collection?: Collection;
    product?: Product;
    proof?: Proof;
    /** Which page slug is being rendered */
    pageSlug?: string;
}
/** Return value from an executor's `getLLMContent()` function */
export interface LLMContentResult {
    sections: LLMContentSection[];
}
/**
 * The `executor` block in `app.manifest.json`.
 * Declares the executor bundle and its exported capabilities.
 */
export interface AppManifestExecutor {
    files: AppManifestFiles;
    /** Name of the factory function that creates a configured executor instance */
    factory?: string;
    /** All named exports from the bundle */
    exports?: string[];
    /** Human-readable description for AI orchestrators and admin UIs */
    description?: string;
    /** LLM content contract — declares the getLLMContent function and its timeout */
    llmContent?: {
        function: string;
        timeout?: number;
        responseShape?: Record<string, any>;
    };
}
/** What causes a server function to run. */
export type AppFunctionTriggerType = 'http' | 'event' | 'cron';
export interface AppFunctionTrigger {
    type: AppFunctionTriggerType;
    /**
     * `event`: event types this function subscribes to, e.g. `['interaction.submitted:comp-entry']`, or
     * `['message.replied:thread']` for replies to this app's messages about a `thread` (needs `sl:replies:read`;
     * the event is a `ServerFunctionReplyEvent`).
     */
    eventTypes?: string[];
    /**
     * `cron`: standard 5-field crontab expression (`"0,30 * * * *"`, `"0 9 * * MON-FRI"`, or `@hourly` /
     * `@daily` / `@weekly` / `@monthly`), evaluated in UTC unless `timezone` is set. At most every 5 minutes.
     */
    schedule?: string;
    /** `cron`: IANA time zone the schedule is read in, e.g. `"Europe/London"` (follows summer time). Default UTC. */
    timezone?: string;
    /** `http`: URL path segment the function is exposed at (defaults to the function `name`). */
    route?: string;
    /** `http`: accepted HTTP methods (defaults to `['POST']`). */
    methods?: Array<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>;
}
/** Who is allowed to invoke an `http`-triggered function. */
export type AppFunctionVisibility = 'admin' | 'public';
/**
 * Whose authority the function runs with — i.e. what `ctx.sl` can do.
 * - `caller`     — runs as the invoking user (their session/JWT). The secure default.
 * - `collection` — runs with collection-admin authority over THIS collection only
 *                  (never a global superuser). Required for `public` functions that
 *                  must perform a privileged server-side action; the author is then
 *                  responsible for validating input and preventing abuse.
 */
export type AppFunctionAuthority = 'caller' | 'collection';
/** One server function declared in the manifest. */
export interface AppFunctionDef {
    /** Stable identifier, unique within the app, e.g. `'submitCompetitionEntry'`. */
    name: string;
    description?: string;
    trigger: AppFunctionTrigger;
    /**
     * `http` only. `admin` = authenticated admin surface; `public` = publicly callable.
     * Ignored for `event`/`cron` (no external caller). Defaults to `admin`.
     */
    visibility?: AppFunctionVisibility;
    /**
     * Whose authority `ctx.sl` carries. Defaults to `caller` (secure by default).
     * `event`/`cron` functions have no caller and always run as `collection`.
     */
    authority?: AppFunctionAuthority;
    /**
     * Required acknowledgment for the sharp edge: a `public` + `collection` function is
     * publicly callable AND runs with elevated collection authority. Set `elevated: true`
     * to confirm you intend that and accept responsibility for validating requests —
     * without it, install/validation fails. Ignored for any other visibility/authority combo.
     */
    elevated?: boolean;
    /**
     * `http` only. Who may call it: the caller must be signed in and in at least ONE of these user
     * groups (by key, e.g. `['qc-controller', 'manager']`), or be a collection admin. Checked by the
     * platform before any of your code runs: anyone else gets `403 NOT_IN_USER_GROUP` (`401
     * SIGN_IN_REQUIRED` when not signed in). Absent = no user group limit. See docs/user-groups.md.
     */
    userGroups?: string[];
    /**
     * Least-privilege capabilities this function needs, surfaced at install for
     * consent and capped at runtime — even for `collection`-authority functions.
     * e.g. `['sl:records:write', 'network:api.example.com', 'secrets:syndigo-key']`.
     * Grammar: `sl:<resource>:<read|write>`, `network` (or `network:<host>`), `secrets:<ref>`.
     * `sl:replies:read` lets the app ask for, hear and read replies to its messages; `sl:messages:write` does not
     * include it. `sl:allcontacts:read` is every contact; `sl:contacts:write` is only the details you are given.
     * `sl:cases:erase` is its own too: `sl:cases:write` does not include it.
     */
    capabilities?: string[];
    /**
     * Default scope for `ctx.sl.appData.*` — `'collection'` (this collection; the default) or
     * `'global'` (the app's app-wide bucket, shared by every collection that installed it). A function
     * whose data is global-by-intent declares `'global'` and then just uses `appData.get()/set()`.
     * Per-call `{ scope }` and the `appData.global` / `appData.collection` handles override this.
     */
    dataScope?: 'collection' | 'global';
    /**
     * Data the platform fetches BEFORE the run and hands over as `ctx.inputs` — no round trip from your
     * code (for isolated functions, no network hop). Same authority and capabilities as the equivalent
     * `ctx.sl` read; a missing, denied or oversized (> 256 KB) input arrives as `null`, never an error.
     * Event-trigger functions get `entity` (the record the event is about) by default; `entity: false`
     * opts out. See server-functions.md → "Inputs".
     */
    inputs?: AppFunctionInputs;
    /** SDK/manifest API version this function targets (pinned for runtime compatibility). */
    apiVersion?: string;
    /** Exported handler name in the functions bundle. Defaults to `name`. */
    handler?: string;
    /**
     * Expose this function to the AI agent as a callable tool (an MCP-shaped facade over the function).
     * Only `http`-trigger functions can be exposed. The agent becomes just another caller surface, so
     * the function's visibility/authority/capabilities apply UNCHANGED — nothing new is granted. The
     * agent-supplied arguments arrive as the function's http request `body`. See agent-tools.md.
     */
    agent?: AppFunctionAgentExposure;
}
/** Opt-in that turns a server function into an agent-callable tool. See agent-tools.md. */
export interface AppFunctionAgentExposure {
    /** When true, offer this `http` function to the agent as a tool. */
    tool: boolean;
    /** Short human label for the tool (tool pickers / approval prompts). */
    title?: string;
    /** Model-facing description — when to use the tool (falls back to the function's `description`). */
    description?: string;
    /**
     * JSON Schema (`{ type: 'object', properties: … }`) for the arguments the agent supplies. They
     * arrive as the function's http request body. Strongly recommended — without it the agent is told
     * the tool takes a free-form object.
     */
    input?: Record<string, any>;
    /**
     * `'auto'` (default) = the agent may call it without confirmation. `'require'` = a human must
     * confirm before each call. Until the human-approval UX ships, `'require'` tools are NOT offered to
     * the autonomous server-side loop (they'd otherwise run unconfirmed).
     */
    approval?: 'auto' | 'require';
    /**
     * Where the tool is offered. `'app'` = the app's own agent runs (admin surface), `'public'` = public
     * assistants, `'assistant'` = the Studio assistant (the admin's agent, docs/assistant-apps.md).
     * Absent = everywhere the function's visibility allows. An assistant-only tool (logic the assistant
     * needs that lives in your code) declares `['assistant']` and never shows in an in-app or public run.
     */
    audience?: Array<'app' | 'public' | 'assistant'>;
}
/** The `functions` block in `app.manifest.json`. Presence means the app ships server functions. */
export interface AppManifestFunctions {
    files: AppManifestFiles;
    definitions: AppFunctionDef[];
}
/** Scope + selector options for `ctx.sl.appData.*`. */
export interface AppDataOpts {
    /** `'collection'` (this collection) or `'global'` (the app's app-wide bucket). Defaults to the function's `dataScope`. */
    scope?: 'collection' | 'global';
    productId?: string;
    variantId?: string;
    batchId?: string;
    /** For `getData`/`setData`/`delete`: the keyed data item id. */
    dataId?: string;
    queries?: Record<string, any>;
}
/** Read/write handle for an app's own durable data. `set` deep-merges the singleton config blob. */
export interface AppDataHandle {
    get(opts?: AppDataOpts): Promise<any>;
    set(data: any, opts?: AppDataOpts): Promise<any>;
    getData(opts?: AppDataOpts): Promise<any>;
    setData(data: any, opts?: AppDataOpts): Promise<any>;
    delete(opts?: AppDataOpts): Promise<any>;
}
/**
 * The capability-gated SmartLinks surface handed to a server function. Two access modes:
 *  - by APP identity — `appData` / `appRecords` are THIS app's OWN data (any scope), gated by the
 *    declared capability only (the caller's role is irrelevant — it's the app's own namespace).
 *  - by CALLER identity — everything else (products, attestations, and `app(id)` cross-app reads)
 *    is bounded by what the invoking user could do through the permissioned API.
 */
/** `ctx.sl.appRecords.claim` result. `conflict` says which unique key was already held. */
export interface AppRecordClaimResult<T = any> {
    record: T;
    created: boolean;
    conflict?: 'singleton' | 'customId';
}
/** `ctx.sl.counters` — this app's atomic named counters in the collection. */
export interface ServerFunctionCounters {
    /** The next value — distinct for every caller, even under a burst. First call returns `start` (default 1). */
    next(name: string, opts?: {
        start?: number;
        by?: number;
    }): Promise<number>;
    /** The last value handed out, or `null` before the first `next`. */
    get(name: string): Promise<number | null>;
}
/** A tap's tag, resolved and checked to belong to this collection. */
export interface ResolvedTag {
    /** Canonical virtual-proof id `<claimSetId>-<code>` — key things to THIS, not the raw input. */
    id: string;
    claimSetId: string;
    code: string;
}
/** Contact details a function may pass to `ctx.sl.contacts.upsert` (plain strings, capped). */
export interface ContactUpsertDetails {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    company?: string;
    locale?: string;
    timezone?: string;
    customFields?: Record<string, string | number | boolean>;
}
/** An interaction event recorded from a server function. */
export interface ServerFunctionInteractionEvent {
    /** The interaction TYPE id — created first in admin with `interactions.admin.ensureType`, kept in config. */
    interactionId: string;
    contactId?: string | null;
    /** e.g. 'entered'. Letters, digits, `. : - _`. Default 'submitted'. */
    outcome?: string;
    metadata?: Record<string, any>;
    productId?: string;
    proofId?: string;
    variantId?: string;
    batchId?: string;
    eventType?: string;
    /**
     * What the event happened in, as a label of your own (`'lot-4'`, `'round-2'`), 1 to 200 characters. Count or
     * list one scope's events apart from the rest.
     */
    scope?: string;
    /**
     * The record this is about: `{ type: 'booking', id, view, params, label }`. Emails the type's flow sends
     * carry it, so a reply opens in Messages against that record, and your `message.replied:<type>` function hears it.
     */
    about?: AboutTarget;
}
/**
 * `ctx.sl.bookings` — THIS app's own bookings, slots and blocks (docs/bookings.md, "In a server
 * function"). Gated by `sl:bookings:read` / `sl:bookings:write` only. Writes are admin-side: any
 * status, the admin zone, any contact — the app's `publicCreate.bookings` rules don't apply, because
 * the function IS the app's rules (hours, queue tokens, payment). The platform's guarantees still do:
 * a clash fails with an Error carrying `code` (SLOT_FULL, RESOURCE_TAKEN, PER_CONTACT_LIMIT,
 * HOLD_EXPIRED, …), `status` and `details`.
 */
export interface ServerFunctionBookings {
    /** Book; pass `idempotencyKey` (e.g. the payment intent id) so a retry returns the first booking (`replayed: true`). */
    create(input: BookingInput): Promise<Booking & {
        replayed: boolean;
    }>;
    get(bookingId: string): Promise<Booking | null>;
    query(params?: BookingListFilters): Promise<PaginatedResult<Booking>>;
    /** The signed-in caller's own bookings (empty when anonymous). */
    mine(params?: BookingListFilters): Promise<PaginatedResult<Booking>>;
    update(bookingId: string, fields: BookingUpdateInput): Promise<Booking>;
    /**
     * held / pending / waitlisted → confirmed (idempotent). A booking waiting for its payment: a request
     * becomes a hold with a pay link; `{ payment: 'waive' }` confirms without payment.
     */
    confirm(bookingId: string, opts?: {
        payment?: 'waive';
    }): Promise<Booking>;
    /** Cancel and give the places back (idempotent). A paid booking is refunded: 'full' (default) | 'none' | an amount. */
    cancel(bookingId: string, opts?: {
        reason?: string;
        refund?: 'full' | 'none' | number;
    }): Promise<Booking>;
    /**
     * Book and pay (docs/bookings.md, "Paid bookings"): held while the person pays on Stripe
     * (`status: 'held'`, the default), or a priced request (`status: 'pending'`). → `checkoutUrl` to send them to.
     */
    checkout(input: BookingCheckoutInput): Promise<Omit<BookingCheckoutResult, 'editToken'> & {
        replayed?: boolean;
    }>;
    /** Refund a paid booking without cancelling it: all that's left, or `amount` (minor units). */
    refund(bookingId: string, opts?: {
        amount?: number;
        reason?: string;
    }): Promise<{
        booking: Booking;
        refunded: number;
        pending: boolean;
    }>;
    /** All-or-nothing move to new claims. */
    move(bookingId: string, input: MoveBookingInput): Promise<Booking>;
    /**
     * Hand a held / pending / confirmed booking to someone else in one step, never empty in between: a shift
     * swapped, an appointment moved to another stylist. `replace` swaps exclusive resources ("type:id" or
     * `{ type, id }`); the new one must be free. docs/server-functions.md.
     */
    reassign(bookingId: string, input: {
        contactId?: string | null;
        replace?: Array<{
            from: string | {
                type: string;
                id: string;
            };
            to: string | {
                type: string;
                id: string;
            };
        }>;
    }): Promise<Booking>;
    extendHold(bookingId: string, holdMinutes: number): Promise<Booking>;
    complete(bookingId: string): Promise<Booking>;
    noShow(bookingId: string): Promise<Booking>;
    /** Take a mistaken outcome back: completed / no_show → confirmed. No confirmation goes again. */
    reopen(bookingId: string): Promise<Booking>;
    /** The door list: who is booked, their ticket codes and who has arrived (docs/bookings.md, "At the door"). */
    door(q: BookingDoorOptions): Promise<BookingDoorList>;
    /** What happened at the door: people let in, marked absent, or a tap taken back. Each item has its own answer. */
    arrivals(input: BookingArrivalsInput): Promise<BookingArrivalsResult>;
    /** One booking's ticket codes: the party's and one for each place. */
    tickets(bookingId: string): Promise<BookingTickets>;
    /** Busy intervals per resource — feed them to `utils.freeTimes` with your schedule. */
    freebusy(q: FreeBusyOptions): Promise<FreeBusyResult>;
    /**
     * How busy: slots, capacity and places booked per app and time bucket across the collection's apps, no
     * names (covers in the restaurant, places at an event). At most 92 days. docs/server-functions.md.
     */
    demand(q: {
        from: string;
        to: string;
        bucket?: '15m' | '1h' | 'day';
        apps?: string[];
        timezone?: string;
    }): Promise<{
        from: string;
        to: string;
        bucket: '15m' | '1h' | 'day';
        timezone: string;
        /** One row per app per bucket. */
        rows: Array<{
            appId: string;
            bucketStart: string;
            slots: number;
            capacity: number;
            booked: number;
            open: number;
        }>;
    }>;
    /** A template to everyone booked on a slot / in a range, each hydrated with their booking. */
    message(input: MessageBookersInput): Promise<MessageBookersResult>;
    slots: {
        create(input: SlotInput): Promise<BookingSlot>;
        createMany(inputs: SlotInput[], opts?: {
            seriesId?: string;
        }): Promise<BookingSlot[]>;
        get(slotId: string): Promise<BookingSlot | null>;
        query(params?: SlotListFilters): Promise<PaginatedResult<BookingSlot>>;
        update(slotId: string, fields: SlotUpdateInput): Promise<BookingSlot>;
        delete(slotId: string): Promise<{
            success: boolean;
        }>;
    };
    blocks: {
        create(input: BlockInput): Promise<BookingAllocation>;
        query(params?: BlockListFilters): Promise<PaginatedResult<BookingAllocation>>;
        delete(blockId: string): Promise<{
            success: boolean;
        }>;
    };
}
/** One write in ctx.sl.transaction. */
export type RecordTransactionOp = {
    op: 'create';
    record: Record<string, any>;
} | {
    op: 'update';
    recordId: string;
    fields: Record<string, any>;
} | {
    op: 'adjust';
    recordId: string;
    by: Record<string, number>;
    atLeast?: Record<string, number>;
    atMost?: Record<string, number>;
} | {
    op: 'delete';
    recordId: string;
}
/** An event in the app's history (BigQuery): commits with the other ops, delivered after. Needs sl:history:write. */
 | {
    op: 'log';
    type: string;
    data?: Record<string, any>;
    entityId?: string;
};
/** One event from an app's history. */
export interface AppHistoryEvent {
    id: string;
    at: string;
    type: string;
    entityId: string | null;
    data: Record<string, any>;
    actorType: 'user' | 'contact' | null;
    actorId: string | null;
}
/** Reading an app's history: its own events in this collection, newest first. */
export interface AppHistoryOptions {
    types?: string | string[];
    entityId?: string;
    /** Exact match on top-level data keys (one value or several). */
    data?: Record<string, string | number | boolean | Array<string | number | boolean>>;
    /** ISO dates. Default: the last 30 days; at most 400 days. */
    from?: string;
    to?: string;
    /** Default 100, at most 1000. */
    limit?: number;
}
/** `ctx.sl.messages.send` input. Give `contactId` or `to: 'caller'`, and `templateId` or `message`. */
export interface ServerFunctionMessage {
    contactId?: string;
    /** The person calling this function (their contact, made if they're signed in and have none yet). */
    to?: 'caller';
    templateId?: string;
    message?: TypedMessage;
    channel?: 'preferred' | 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet';
    /** Extra Liquid variables. */
    props?: Record<string, unknown>;
    /** Records to hydrate into the template (`{ booking: 'B-123' }`, `{ productId }` …), as comm/send. */
    include?: Record<string, unknown>;
    about?: AboutTarget;
    /** A label for the log (`'booking-cancelled'`). */
    ref?: string;
    attach?: EmailAttachmentSpec[];
    /**
     * `'app'`: what they write back to an email, a text or a WhatsApp message comes to Messages and to this app
     * (the `message.replied` event), not to the business's own mailbox. Needs `about`, naming this app's own
     * record, and `sl:replies:read`.
     */
    replies?: 'app';
}
export type ServerFunctionMessageResult = {
    ok: true;
    channel: 'email' | 'sms' | 'whatsapp' | 'push' | 'wallet';
    messageId?: string;
    attachmentsLeftOut?: string[];
    /** Only when you asked with `replies: 'app'`: `null` = sent, but replies can't come back to the app (a push or wallet message, a sender nobody can reply to, or replies are off). */
    repliesTo?: 'app' | null;
} | {
    ok: false;
    reason: 'opted_out' | 'no_channel' | 'no_contact' | 'template_not_found';
};
export interface ServerFunctionSl {
    /**
     * Work orders: what work is under way (`sl:workorders:read` / `:write`). Any app may read a work
     * order; only the app that owns it may change it. Needs `authority: 'collection'`. See docs/operations.md.
     */
    workOrders: WorkOrdersApi;
    /**
     * Stock: how much of a product is in each container, changed only through movements, and a product's
     * position (`sl:stock:read` / `:write`). Shared by every app in the collection. Needs
     * `authority: 'collection'`.
     */
    stock: StockApi;
    /** Bills of materials: what a product is made of (`sl:boms:read` / `:write`). Needs `authority: 'collection'`. */
    boms: BomsApi;
    /** What a batch or item was really made from (`sl:madefrom:read` / `:write`). Needs `authority: 'collection'`. */
    madeFrom: MadeFromApi;
    /** Several work order, stock, bill of materials and made-from writes, all or nothing. */
    operations: OperationsApi;
    /**
     * Companies: the customer that isn't one person, and the people at each (`sl:companies:read` /
     * `:write`). The business's shared customer list, so it needs `authority: 'collection'`. A function
     * can't delete or merge them. See docs/companies.md.
     */
    companies: CompaniesApi & ServerFunctionCompanyReads;
    /**
     * The standard query, one call per object: find, count and total (`ctx.sl.query.orders({ where, groupBy,
     * aggregates })`), with the body and answer of `orders.admin.query`. Read only. Each object needs its own
     * read permission (`sl:orders:read`), one reached through `expand` too, and `authority: 'collection'`.
     * See docs/reports.md.
     */
    query: ServerFunctionQueries;
    /** THIS app's bookings, slots and blocks (`sl:bookings:read` / `sl:bookings:write`). */
    bookings: ServerFunctionBookings;
    /**
     * THIS app's records (own namespace): create / update / upsert / delete / get / query / listTypes,
     * plus `claim(fields)` — a race-safe UNIQUE create. The record names a unique key — `singletonPer`
     * (+ its anchor, e.g. `{ singletonPer: 'proof', proofId }`) and/or `customId` — and is inserted only
     * if the key is free; otherwise the record holding it comes back UNCHANGED with `created: false`.
     * Of any number of concurrent claims on one key, exactly one is created (the database decides).
     */
    appRecords: {
        claim(fields: Record<string, any>): Promise<AppRecordClaimResult>;
        /**
         * Numbers in a record's `data`, changed in place in one statement: two scanners on one bin never lose
         * a count. `by` `{ qty: -5 }` (missing counts as 0). `atLeast` / `atMost` are checked on the values
         * AFTER the change: `{ atLeast: { qty: 0 } }` never takes a bin below zero. Refusals carry `code`:
         * `NOT_FOUND`, `NOT_A_NUMBER`, `CONDITION_FAILED` (with `current` values). → the updated record.
         */
        adjust(recordId: string, by: Record<string, number>, opts?: {
            atLeast?: Record<string, number>;
            atMost?: Record<string, number>;
        }): Promise<any>;
        /** Totals over THIS app's records: count, sum/avg/min/max of data numbers, grouped by data keys. */
        aggregate(params?: import('./appObjects.js').AggregateInput): Promise<import('./appObjects.js').AggregateResult & Record<string, unknown>>;
        /**
         * Every record of one type, with its data: a set-up list (every machine, with its rate). Up to 5,000
         * (more → `TOO_MANY`: page with `query`). Read from cache for types the manifest declares `small`,
         * cleared on every write. A record type or a declared type id. → mapped records, oldest first.
         */
        all(recordType: string): Promise<any[]>;
        [method: string]: any;
    };
    /**
     * Pickers: a small list for "pick a machine" or "pick a hold reason", served from cache and cleared on
     * every write. `source` is `type:<record type or declared type id>` (the app's records of it: label,
     * second line, on/off and order as the manifest's `data` block says) or `list:<list id>` (a value list
     * the app declares in `data.lists`; the entry's `id` is the value's code). Pass the `version` you hold
     * to get `{ unchanged: true }` back; a type of more than 2,000 entries answers `mode: 'search'` and
     * wants `q`. Needs `sl:records:read`. docs/admin-lists-and-pickers.md
     */
    appOptions: {
        get(source: string, opts?: {
            q?: string;
            version?: string;
        }): Promise<import('./appOptions.js').AppOptionsResult>;
    };
    /**
     * The collection's user groups: who is in them, the groups themselves, and putting people in and out
     * (`sl:usergroups:read` / `:write`, and collection authority). `members(keys)` is for staff lists and
     * addressing a team: at most 500 people, sorted by name. docs/user-groups.md
     */
    userGroups: ServerFunctionUserGroups;
    /**
     * Several record writes that land together or not at all (take 5 from bin A AND add 5 to order line B
     * AND log the move). Needs `sl:records:write`; THIS app's records in THIS collection only. A failing op
     * rolls everything back; its error says which (`opIndex`) and why (`code`). With `idempotencyKey`, a
     * repeat of the key (a scanner retrying after a dropped signal) returns the first results
     * (`replayed: true`) instead of writing twice; keys are remembered for 30 days.
     */
    transaction(ops: RecordTransactionOp[], opts?: {
        idempotencyKey?: string;
    }): Promise<{
        results: any[];
        replayed: boolean;
    }>;
    /**
     * The app's HISTORY: append-only events kept in BigQuery (stock moved, a count taken, an order shipped),
     * so the app's records hold current state and never grow with activity. `log` (`sl:history:write`)
     * stores one event (it arrives within seconds; a failed delivery is retried, never lost); inside a
     * transaction use a `log` op instead, so it commits with the change. `query` (`sl:history:read`) reads
     * this app's events in this collection, newest first.
     */
    history: {
        log(type: string, data?: Record<string, any>, opts?: {
            entityId?: string;
        }): Promise<{
            id: string;
        }>;
        query(params?: AppHistoryOptions): Promise<AppHistoryEvent[]>;
    };
    /** Atomic named counters for this app in this collection (`sl:data:write` / `sl:data:read`). */
    counters: ServerFunctionCounters;
    /** Tags (`sl:tags:read`): `resolve(id)` → the real tag in THIS collection, or `null` for a made-up id. */
    tags: {
        resolve(id: string): Promise<ResolvedTag | null>;
        /**
         * "This phone touched that tag just now": pass what the tap URL carried and a purpose ('clock').
         * `fresh` = a secure tag, not replayed, and this tap not used for this purpose before.
         */
        verifyTap(input: {
            claimSetId: string;
            code: string;
            d?: string;
            c?: string;
            purpose?: string;
        }): Promise<{
            valid: boolean;
            fresh: boolean;
            reason?: string;
            secure: boolean;
            tag: ResolvedTag | null;
            counter?: number;
        }>;
    };
    /**
     * Contacts (`sl:contacts:write`). `upsert` finds by email/phone or creates, and only FILLS EMPTY
     * fields — never overwrites (details typed by a visitor are unverified). `forCaller` is the signed-in
     * caller's own contact with its tags and custom fields (null when anonymous) — check a member's level
     * (`customFields.level`) here before returning member-only content. It includes staff-only fields:
     * return only what the caller may see. Never return contact ids to public callers.
     *
     * The rest (`get`, `search`, `query`, `update`…) reach every contact the business has, and need
     * `sl:allcontacts:read` / `:write` and collection authority. docs/server-functions.md, "People and conversations".
     */
    contacts: {
        upsert(details: ContactUpsertDetails): Promise<{
            contactId: string;
            created: boolean;
        }>;
        forCaller(): Promise<CallerContact | null>;
    } & ServerFunctionAllContacts;
    /** What a person agreed to receive, and how they can be reached (`sl:consent:read`, collection authority). Read only. */
    comms: ServerFunctionComms;
    /** Email the business's own staff (`sl:team:write`): the team address, a user group, or one member of staff. */
    team: ServerFunctionTeam;
    /** THIS app's cases and their history (`sl:cases:read` / `:write` / `:erase`, collection authority). */
    cases: ServerFunctionCases;
    /** THIS app's threads and the replies under them (`sl:threads:read` / `:write`), under any authority. */
    threads: ServerFunctionThreads;
    /** The business's Messages, to read (`sl:conversations:read`, collection authority). */
    conversations: ServerFunctionConversations;
    /** What people wrote back to this app's messages, and the files they sent (`sl:replies:read`, collection authority). */
    replies: ServerFunctionReplies;
    /**
     * Files of this app's own, private and temporary unless kept (`sl:files:read` / `:write`): `create`, `fetch`,
     * `get`, `read`, `link`, `extract`, `keep`, `remove`, `list`. docs/server-functions.md, "Temporary and fetched files".
     */
    files: any;
    /**
     * Interactions (`sl:interactions:write`). `record` stores an event of one of THIS app's interaction
     * types (refused if the type doesn't exist), runs the type's effects and emits `interaction.submitted`.
     */
    interactions: {
        record(event: ServerFunctionInteractionEvent): Promise<{
            eventId: string;
        }>;
    };
    /**
     * Messages (`sl:messages:write`): message one person through the platform — a template or a typed
     * message, on their preferred channel (or one you name), logged with this app and what it's `about`, so
     * it shows in Messages and on the contact's Activity and a reply finds its way back. Service messages
     * only (confirmations, reminders, cancellations, updates); the person's opt-outs are respected. Someone
     * who can't be reached is an answer — `{ ok: false, reason }` — not an error. `replies: 'app'` brings what
     * they write back to this app. docs/comms.md.
     */
    messages: {
        send(input: ServerFunctionMessage): Promise<ServerFunctionMessageResult>;
    };
    /**
     * Memberships (`sl:memberships:read` / `sl:memberships:write`): plans, and who holds which. Check a
     * members-only page with `memberOf()` (the caller, or `{ contactId | userId }`). Write: grant a plan by hand
     * (free, honorary, paid another way), end or cancel one. Joining with a payment is always the member's own
     * Stripe checkout (`memberships.start` in the browser), never here. docs/memberships.md.
     */
    memberships: {
        plans(): Promise<Array<import('./memberships.js').Plan & {
            prices: import('./memberships.js').PlanPrice[];
        }>>;
        list(params?: import('./memberships.js').SubscriptionListFilters): Promise<import('./memberships.js').SubscriptionPage<import('./memberships.js').PlanSubscription>>;
        get(subscriptionId: string): Promise<import('./memberships.js').PlanSubscription | null>;
        mine(): Promise<import('./memberships.js').PlanSubscription[]>;
        memberOf(who?: {
            contactId?: string;
            userId?: string;
        }): Promise<import('./memberships.js').MembershipStatus>;
        grant(input: import('./memberships.js').SubscriptionGrantInput): Promise<import('./memberships.js').PlanSubscription>;
        end(subscriptionId: string, opts?: {
            reason?: string;
        }): Promise<import('./memberships.js').PlanSubscription>;
        cancel(subscriptionId: string, opts?: {
            atPeriodEnd?: boolean;
        }): Promise<import('./memberships.js').PlanSubscription>;
        reapply(who: {
            contactId?: string;
            userId?: string;
        }): Promise<{
            level?: string | null;
            groups: string[];
        }>;
    };
    /**
     * Platform tools (`tools:<name>` or `tools:<family>.*`, e.g. `tools:pdf.create`, `tools:pdf.*`):
     * pdf.create, pdf.merge, pdf.fill, pdf.inspect, pdf.render, pdf.decodeBarcodes, pdf.inspectGraphics,
     * pdf.preflight, pdf.printReady, pdf.edit, image.transform, image.ocr, pdf.extract. Runs as THIS collection whatever the caller
     * (authorised by the declaration, billed to the collection), rate-limited per collection. Returns the
     * tool's result; a failure throws an Error with `code` (e.g. bad_args, busy, too_many_pages).
     */
    tools: {
        run<T = any>(name: string, args?: Record<string, any>): Promise<T>;
    };
    /**
     * The collection's files (`sl:assets:read` / `sl:assets:write`, and collection authority): read any
     * asset, save what the function makes as an asset of THIS app, and change or remove only this app's
     * own. read/create/replace carry the file as base64 (up to 7 MB); bigger files go straight to storage
     * with startUpload -> PUT to `sessionUrl` -> finishUpload, and are read by fetching the asset's `url`.
     */
    assets: ServerFunctionAssets;
    /**
     * Ask a model (`sl:ai:write`, any authority): a prompt, files (PDFs, photos, text), and optionally a
     * JSON Schema for a structured answer in `data`. The collection's AI budget is ENFORCED: when it is
     * used up the call throws `AI_BUDGET_EXCEEDED` / `AI_CREDITS_EXHAUSTED` (402) before anything is spent.
     */
    ai: ServerFunctionAi;
    /** Products, scoped by caller authority + declared capability. */
    products: any;
    /**
     * Attestations, scoped by caller authority + declared capability: `create(fields)` (a correction:
     * `correctsId` + `reason`), `list({ subjectType, subjectId } | { attestationType }, recordedAfter?,
     * recordedBefore?, withCorrected?, limit? })` → an array, and `summary({ subjects, attestationType,
     * groupBy, bySubject? })`. docs/attestations.md, docs/server-functions.md.
     */
    attestations: any;
    /**
     * THIS app's durable data/config. Default scope follows the function's declared `dataScope`
     * (else `collection`). `appData.global` / `appData.collection` force a scope regardless.
     * Own-data access is gated by `sl:data:read` / `sl:data:write` only.
     */
    appData: AppDataHandle & {
        global: AppDataHandle;
        collection: AppDataHandle;
    };
    /**
     * Read ANOTHER app's data in this collection, by CALLER identity — only what the invoking user
     * could read (admin sees all; otherwise public-filtered, private fields stripped). Read-only;
     * never another app's private/global store, never another collection. Gated by `sl:data:read`.
     */
    app(appId: string): {
        data: Pick<AppDataHandle, 'get' | 'getData'>;
    };
}
/** An asset as server code sees it. `url` is the current file; `assetUrl` the address that never changes. */
export interface ServerFunctionAsset {
    id: string;
    appId: string | null;
    productId: string | null;
    proofId: string | null;
    name: string;
    assetType: string;
    mimeType: string | null;
    size: number | null;
    width: number | null;
    height: number | null;
    hash: string | null;
    /** `null` for a private file: open it with `link` or `read`. */
    url: string | null;
    assetUrl: string | null;
    thumbnail: string | null;
    labels: string[];
    metadata: Record<string, any>;
    /** `private`: one of this app's own private files (docs/private-assets.md); opened only through `link` or `read`. */
    access: AssetAccess;
    /** How many earlier files replace() has kept. */
    versions: number;
    status: string;
    createdAt: string;
    updatedAt: string;
}
/** A file going into server code's calls: bytes as base64 (or plain text). */
export type ServerFunctionFileInput = {
    base64: string;
    contentType: string;
} | {
    text: string;
    contentType?: string;
};
/** `ctx.sl.assets` - the collection's files from server code. */
export interface ServerFunctionAssets {
    /** Files shared with people outside the business: `sl:assetshares:read` / `:write`, a permission of its own. */
    shares: ServerFunctionAssetShares;
    /** Another app's private file answers `null`, as if it weren't there. */
    get(assetId: string): Promise<ServerFunctionAsset | null>;
    /** This app's own private files are listed only when `appId` is this app's id; another app's never. */
    list(params?: {
        productId?: string | null;
        proofId?: string | null;
        appId?: string | null;
        labels?: string | string[];
        assetType?: string;
        limit?: number;
        offset?: number;
    }): Promise<ServerFunctionAsset[]>;
    read(assetId: string, opts?: {
        as?: 'base64';
    }): Promise<{
        id: string;
        name: string;
        contentType: string;
        size: number;
        base64: string;
    }>;
    read(assetId: string, opts: {
        as: 'text';
    }): Promise<{
        id: string;
        name: string;
        contentType: string;
        size: number;
        text: string;
    }>;
    /** `private: true` keeps it as one of this app's own private files: no address, never listed, opened only by the business's admins and this app (docs/private-assets.md). */
    create(input: ServerFunctionFileInput & {
        name: string;
        productId?: string;
        proofId?: string;
        labels?: string[];
        metadata?: Record<string, any>;
        private?: boolean;
    }): Promise<ServerFunctionAsset>;
    /**
     * A link to the file. A private file of this app: a link that works for `minutes` (15 unless asked, at most a
     * day), logged. A public file: its lasting address, `permanent: true`. Hand it to the person who should have it;
     * don't store it.
     */
    link(assetId: string, opts?: {
        minutes?: number;
    }): Promise<AdminAssetLink>;
    /** A new file for one of this app's assets: same id and address, the old file kept as a version. */
    replace(assetId: string, input: ServerFunctionFileInput & {
        name?: string;
    }): Promise<ServerFunctionAsset>;
    update(assetId: string, patch: {
        name?: string;
        labels?: string[];
        metadata?: Record<string, any>;
    }): Promise<ServerFunctionAsset>;
    remove(assetId: string): Promise<{
        id: string;
        deleted: true;
    }>;
    /** A large file: PUT its bytes to `sessionUrl` (declare `network:storage.googleapis.com`), then finishUpload. */
    startUpload(input: {
        name: string;
        contentType: string;
        productId?: string;
        proofId?: string;
        replaceAssetId?: string;
    }): Promise<{
        uploadId: string;
        sessionUrl: string;
        expiresAt: string;
    }>;
    finishUpload(uploadId: string, input?: {
        name?: string;
        metadata?: Record<string, any>;
    }): Promise<ServerFunctionAsset>;
}
/** `ctx.sl.ai.generate` - what to ask. */
export interface ServerFunctionAiInput {
    prompt?: string;
    system?: string;
    /** Up to 10, 7 MB in all: an asset (needs sl:assets:read), bytes, or text. */
    files?: Array<{
        assetId: string;
    } | {
        base64: string;
        contentType: string;
    } | {
        text: string;
        name?: string;
    }>;
    /** A JSON Schema: the answer is parsed into `data`. */
    schema?: Record<string, any>;
    /** 'fast' (default) is quick and cheap; 'best' thinks harder and costs more. */
    quality?: 'fast' | 'best';
}
/** `ctx.sl.ai` - model calls from server code, metered to the collection. */
export interface ServerFunctionAi {
    generate<T = any>(request: ServerFunctionAiInput): Promise<{
        text: string;
        data?: T;
        model: string;
        usage: {
            inputTokens: number;
            outputTokens: number;
        };
    }>;
}
/** Identity of whoever invoked a server function. */
export interface ServerFunctionCaller {
    /** Authenticated user id, or `null` for anonymous/public/system invocations. */
    userId: string | null;
    /** True when no authenticated user is present (public/anonymous call, or event/cron). */
    anonymous: boolean;
    /** Request origin/referer, when available (`http` trigger). */
    origin?: string | null;
    /** Client IP, when available (`http` trigger). */
    ip?: string | null;
    /** How the function was triggered. */
    via: AppFunctionTriggerType;
    /**
     * Keys of the user groups the caller is in, e.g. `['qc-controller', 'warehouse']`. Empty when nobody
     * is signed in (and for `event`/`cron`). Use it for finer rules than the declaration's `userGroups`
     * allows ("a manager may also override"). See docs/user-groups.md.
     */
    userGroups: readonly string[];
}
/** The signed-in caller's own contact, as a server function sees it (`ctx.sl.contacts.forCaller()`). */
export interface CallerContact {
    /** The contact's own id. Other records name it `contactId`. */
    id: string;
    email: string | null;
    phone: string | null;
    firstName: string | null;
    lastName: string | null;
    displayName: string | null;
    tags: string[];
    /** The collection's custom contact fields — including staff-only ones (a member's level, a paid-until date). */
    customFields: Record<string, unknown>;
}
/**
 * The context handed to every SmartLinks server function. The platform builds a
 * fresh one per invocation and pre-scopes each handle to the function's declared
 * authority + capabilities. The function receives only handles already narrowed
 * to what it declared — no raw keys, no ambient superuser client.
 */
export interface ServerFunctionContext {
    collectionId: string;
    appId: string;
    /**
     * SmartLinks SDK, pre-scoped to the function's declared `authority`:
     *  - `caller`     → scoped to the invoking user (their JWT).
     *  - `collection` → scoped to a collection-admin principal for THIS collection
     *                   only — never a global superuser.
     * Declared `capabilities` cap what these calls may do.
     */
    sl: ServerFunctionSl;
    /**
     * Capability-gated secret access (both require the `secrets:<ref>` capability).
     * `get(ref)` resolves the collection's OWN secret first (a client's credential), then falls back
     * to the app-level secret (the developer's shared singleton, installed once per instance).
     * `app(ref)` reads the app-level secret only, skipping the collection store.
     */
    secrets: {
        get(ref: string): Promise<string | null>;
        app(ref: string): Promise<string | null>;
    };
    /** Who invoked this function. */
    caller: ServerFunctionCaller;
    /** Outbound HTTP — present only when the `network` capability is declared (host-scoped if `network:<host>`). */
    fetch: typeof fetch;
    /** Structured logging captured into run telemetry. */
    log: (message: string, data?: Record<string, any>) => void;
    /** Data prefetched for this run, per the definition's `inputs` (read-only; `{}` when none). */
    inputs: Readonly<ServerFunctionInputs>;
}
/** What a function asks to have prefetched (`AppFunctionDef.inputs`). */
export interface AppFunctionInputs {
    /** Event triggers: the record the event is about — product (needs `sl:products:read`), app record of
     *  this app (`sl:records:read`), the interaction event itself, or a reply to this app's email
     *  (`sl:replies:read`). On by default; `false` opts out. */
    entity?: boolean;
    /** The collection's public record. */
    collection?: boolean;
    /** This app's config for the collection — e.g. its `interactionIds`. Needs `sl:data:read`. */
    appConfig?: boolean;
    /** Http triggers: a product named by the request. Needs `sl:products:read`. */
    product?: {
        from: `body.${string}` | `query.${string}` | 'path';
    };
}
/** `ctx.inputs` — what was prefetched for this run (keys you declared; `null` when unavailable). */
export interface ServerFunctionInputs {
    /** The thing the event is about. Its shape depends on the event, so it is left open. */
    entity?: Record<string, any> | null;
    /** The collection, as a public read returns it. */
    collection?: Collection | null;
    /** This app's own config: the shape is the app's. */
    appConfig?: Record<string, any> | null;
    product?: Product | null;
}
/**
 * What a function listening for `message.replied` (or `message.replied:<about.type>`) is handed as `event`:
 * somebody replied to a message this app sent. Ids only; the words are in `ctx.inputs.entity`
 * (`ServerFunctionReply`). A run that throws is tried again (up to 10 tries over about three and a half
 * hours), so act once per `messageId`. Return `{ handled: true }` to close the conversation.
 * See server-functions.md → "Hearing replies to your messages".
 */
export interface ServerFunctionReplyEvent {
    /** `message.replied` or `message.replied:<about.type>`, whichever the function listens for. */
    type: string;
    entityType: 'message';
    /** The reply's id, the same as `context.messageId`. */
    entityId: string;
    context: {
        /** This app. */
        appId: string;
        /** The reply. */
        messageId: string;
        /** Its conversation in Messages. */
        conversationId: string;
        /** Who replied: the person the message was sent to. */
        contactId: string;
        channel: 'email' | 'sms' | 'whatsapp';
        /** The message of this app's that it answers. */
        inReplyTo: string;
        /** What that message was about: this app's own record. */
        about: {
            type: string;
            id: string;
        };
        /**
         * Texts and WhatsApp only. `'quoted'`: they answered that very message. `'latest'`: it is taken to answer the
         * last message they were sent, which is a good guess and no more. Before showing their words to anyone
         * else, act on `'quoted'` only.
         */
        matchedBy?: 'quoted' | 'latest';
    };
}
/** The reply itself: `ctx.inputs.entity` in a function listening for `message.replied`. Needs `sl:replies:read`. */
export interface ServerFunctionReply {
    /** The `messageId` in the event. */
    id: string;
    conversationId: string;
    contactId: string;
    channel: 'email' | 'sms' | 'whatsapp';
    inReplyTo: string;
    subject: string | null;
    /** What they wrote, without the quoted email and signature. `null` when it can't be read; can be empty. */
    text: string | null;
    /** What came with it. Open one with `ctx.sl.replies.file(id, index)`. */
    attachments: Array<{
        filename: string;
        contentType: string;
        size: number;
    }>;
    /** When it was sent. Read it with `new Date(createdAt)`: text or a date, depending on where the function runs. */
    createdAt: string | Date;
}
/** The HTTP request handed to an `http`-trigger function as `event`. */
export interface ServerFunctionHttpEvent<TBody = any> {
    method: string;
    /** Parsed JSON body (when the request was JSON). */
    body: TBody;
    query: Record<string, any>;
    /** Raw request headers (lower-cased keys). */
    headers: Record<string, any>;
    /** Raw request body bytes, when captured — for non-JSON inputs (XML, form, …). */
    rawBody?: string | Buffer | null;
    /** The request `content-type`, if any. */
    contentType?: string | null;
}
/**
 * The signature every SmartLinks server function implements.
 *
 * RETURN CONTRACT (http trigger): whatever you return **is** the HTTP response.
 *  - a plain value → JSON body, HTTP 200 (no `{ ok, result }` envelope);
 *  - a web-standard `Response` → passed through verbatim (your status, headers, content-type, body —
 *    XML, CSV, binary, redirect, custom status);
 *  - throwing → HTTP 500 `{ error, message, code }`. For expected errors, return a `Response` with
 *    your own 4xx/5xx.
 */
export type ServerFunctionHandler<TEvent = any, TResult = any> = (ctx: ServerFunctionContext, event: TEvent) => Promise<TResult> | TResult;
/**
 * Shape of `app.admin.json` -- the separate admin configuration file pointed to
 * by `AppManifest.admin`. Fetch this file yourself when you need setup / import /
 * tunable / metrics details; it is not inlined in the manifest.
 *
 * @example
 *   const adminUrl = new URL(manifest.admin!, appBaseUrl);
 *   const adminConfig: AppAdminConfig = await fetch(adminUrl).then(r => r.json());
 */
export interface AppAdminConfig {
    $schema?: string;
    /**
     * Path (relative to the app's public root) to an AI guide markdown file.
     * Provides natural-language context for AI-assisted configuration.
     * @example "ai-guide.md"
     */
    aiGuide?: string;
    setup?: {
        description?: string;
        questions?: Array<{
            id: string;
            prompt: string;
            type: string;
            default?: any;
            required?: boolean;
            options?: Array<{
                value: string;
                label: string;
            }>;
        }>;
        configSchema?: Record<string, any>;
        saveWith?: {
            method: string;
            scope: 'collection' | 'product' | string;
            admin?: boolean;
            note?: string;
        };
        contentHints?: Record<string, {
            aiGenerate?: boolean;
            prompt?: string;
        }>;
    };
    import?: {
        description?: string;
        scope?: string;
        fields?: Array<{
            name: string;
            type: string;
            required?: boolean;
            default?: any;
            description?: string;
        }>;
        csvExample?: string;
        saveWith?: {
            method: string;
            scope: string;
            admin?: boolean;
            note?: string;
        };
    };
    tunable?: {
        description?: string;
        fields?: Array<{
            name: string;
            description?: string;
            type: string;
            options?: string[];
        }>;
    };
    metrics?: {
        interactions?: Array<{
            id: string;
            description?: string;
        }>;
        kpis?: Array<{
            name: string;
            compute?: string;
        }>;
    };
}
/**
 * SmartLinks App Manifest -- the app.manifest.json structure.
 *
 * Setup, import, tunable, and metrics configuration lives in a separate
 * `app.admin.json` file. Use the `admin` field to locate and fetch it.
 */
/** The caller-supplied params a public view expects. */
export interface PublicViewOptions {
    /** Params the view REQUIRES to render (e.g. `['collectionId','pageId']`). */
    required?: string[];
    /** Params the view can use if present (e.g. `['orientation','theme']`). */
    optional?: string[];
}
/**
 * A declared PUBLIC VIEW of the app — a STANDALONE, freeform screen served over the app's single
 * public bundle (`index.html` → HashRouter), enumerable/targetable by the platform + Dev Hub instead
 * of guessing at undeclared hash routes. A view is `route` + fixed params (`set`) + caller `params`.
 *
 * PUBLIC VIEWS ARE NOT PORTAL. They are completely external, independent pages — display boards,
 * projector/kiosk screens, dashboards, public share pages. Their ONLY input is URL parameters (often a
 * `collectionId`, as a plain param). They expect NO portal wrapper, NO host-managed auth/session, and
 * NO physical-twin context (no QR/NFC/tag scan). They open at a URL and stand alone.
 *
 * This is distinct from the two PORTAL-side surfaces, which are declared elsewhere and are context-fed
 * by the physical twin the portal resolves:
 *  - WHERE the app renders inside portal (collection/product/batch/variant/proof) → the module
 *    registry `components.*` (see prove docs/design/module-registry-fields.md).
 *  - The different entry points portal MENUS/TABS/SIDE-MENUS link to (e.g. one app with a list view
 *    and a calendar view) → `linkable`/DeepLinkEntry below.
 * See docs/design/public-views.md.
 */
export interface PublicView {
    /** Stable id, unique within the app. */
    id: string;
    /** Human label (Dev Hub dropdown, platform pickers). */
    title: string;
    /** Hash route within the public bundle. Defaults to `/`. */
    route?: string;
    /** Query params this view PINS (e.g. `{ tvMode: 'true' }`), merged under the caller's params. */
    set?: Record<string, string>;
    /** The params the caller supplies via the URL. */
    params?: PublicViewOptions;
}
/**
 * One ADMIN VIEW of the app: a screen of its admin side that a host or the assistant can open by name
 * ("the campaigns list", "one campaign", "bookings for a day"). An app declares them once, in
 * `app.manifest.json#adminViews`, and the same list drives three things:
 *  - the app's own side menu (`group` main and settings; see prove docs/design/core-app-layout.md),
 *  - Studio's workspace menu, which can carry an app's areas itself (it then opens the app with
 *    `chrome=none` and the app hides its own menu),
 *  - the Studio assistant, which opens a view while it talks (`smartlinks:navigate`).
 * Admin views are NOT portal pages (`linkable`) and NOT standalone screens (`publicViews`).
 * See docs/admin-views.md and `SL.adminViews`.
 */
export interface AdminView {
    /** Stable id, unique within the app (`campaigns`, `campaign`, `campaign.results`). Hosts keep it. */
    id: string;
    /** The label in a menu: short, the business's words ("Campaigns", "Message log"). */
    title: string;
    /**
     * Hash route within the admin page, with `{name}` placeholders for the params it needs:
     * `"/campaigns"`, `"/campaigns/{campaignId}"`, `"/day/{date}"`. Only a `report` with `data` may leave
     * it out of the manifest: it has no page, and the platform draws it.
     */
    path: string;
    /**
     * Where the view sits:
     * - `main` (default): an area in the side menu, in declared order;
     * - `settings`: pinned at the bottom of the menu;
     * - `record`: inside one record (a campaign, a product). Not in the main menu: opening the record
     *   swaps the menu for the record's own views, headed by "← back to" its `within` area;
     * - `report`: a report for someone who reads and does not change things. Studio lists every
     *   installed app's reports in one place, Reports. See docs/reports.md.
     */
    group?: 'main' | 'settings' | 'record' | 'report';
    /**
     * The view this one sits inside. A record's first view names its area (`campaign` within
     * `campaigns`); the record's other views name the record's first view (`campaign.results` within
     * `campaign`).
     */
    within?: string;
    /** A Lucide icon name, kebab-case (`megaphone`, `scroll-text`, `package`). */
    icon?: string;
    /** One line on what the screen shows, for the assistant ("Every message sent and what happened to it"). */
    description?: string;
    /**
     * The params the view takes, each with a few words on what it is (`{ campaignId: "a campaign's id",
     * status: "draft | scheduled | sent" }`). A `{name}` in `path` is required; any other is optional
     * and travels as a query param. Platform context (collectionId, appId, …) is never listed.
     */
    params?: Record<string, string>;
    /**
     * For a `report`: the `id` of one of the app's home cards (`adminCards.cards`), its headline
     * figure. Reports shows it above the list, and it opens this report.
     */
    card?: string;
    /**
     * For a `report`: what the reader may choose and the report reacts to (a period, a product, a
     * status, an order). The host draws the controls and hands each choice to the report as a param.
     * @see ReportResponds
     */
    responds?: ReportResponds;
    /**
     * For a `report`: the app's http server function that hands over its figures. The platform then draws
     * the report, makes it a PDF, and can put it in a management report that is emailed on a timer. The
     * function is given a `ReportQuestion` and answers a `ReportAnswer`. See docs/reports.md.
     */
    data?: {
        function: string;
    };
}
/** A named period of time a report can cover. A reader's own dates arrive as `from` and `to` instead. */
export type ReportPeriodName = 'today' | 'yesterday' | 'last-7-days' | 'last-30-days' | 'last-90-days' | 'this-week' | 'last-week' | 'this-month' | 'last-month' | 'this-quarter' | 'last-quarter' | 'this-year' | 'last-year' | 'last-12-months';
/**
 * What a report responds to. The host (Studio's Reports) draws one control for each and hands the
 * reader's choice to the report as params on its path; `reports.conditions` reads them. A report
 * declares only what it really reacts to: a control that changes nothing is worse than none.
 */
export interface ReportResponds {
    /** It covers a period of time: `true`, or the period it opens on (default `last-30-days`). Params: `period`, or `from` and `to` (`2026-12-01`). */
    period?: boolean | {
        default?: ReportPeriodName;
    };
    /** It can be set against the period before, or the same dates a year before. Param: `compare` (`before`, `year-before`, `none`). */
    compare?: boolean;
    /** The cuts of time its lines can be drawn by. With two or more, the reader chooses. Param: `by`. */
    by?: Array<'day' | 'week' | 'month' | 'year'>;
    /** Everything else it can be narrowed or ordered by. Each arrives as the param named by its `key`. */
    filters?: ReportFilter[];
}
/** One thing a report can be narrowed or ordered by, besides time. */
export interface ReportFilter {
    /** The param's name: `productId`, `status`, `sort`. Never a name the platform uses (`period`, `from`, `to`, `compare`, `by`, `timeZone`, `app`, `report`, `path`, `collectionId`, `appId`, `lang`, `chrome`). */
    key: string;
    /**
     * What it is, which decides the control: `product` (a product picker; the value is its id),
     * `choice` (one of `options`, or several with `many`), `text` (words to search for),
     * `toggle` (on or off). An order to sort by is a `choice` with the key `sort`.
     */
    kind: 'product' | 'choice' | 'text' | 'toggle';
    /** The control's label, in the business's words ("Product", "Status", "Order by"). */
    label: string;
    /** `choice`: what can be chosen. */
    options?: Array<{
        value: string;
        label: string;
    }>;
    /** `choice`: several can be chosen at once. They arrive separated by commas. */
    many?: boolean;
    /** The value when the reader has chosen nothing (`choice`: one of the option values; `toggle`: `"true"`). */
    default?: string;
}
export interface AppManifest {
    $schema?: string;
    /**
     * The roles this app provides for other apps, from the fixed published list ({@link APP_ROLES}):
     * `["membership.status", "membership.join", "membership.gate", "membership.manage"]`. Other apps embed
     * them by role (`<EmbeddedWidget role="membership.join" />`) without naming this app, and the business
     * picks which installed app provides a role when two do. Mark the widget component that fills each
     * role with `widgets.components[].role`. Unknown names are ignored. See docs/widgets.md → "Embedding by role".
     */
    provides?: AppRole[];
    meta?: {
        name: string;
        description?: string;
        version: string;
        platformRevision?: string;
        appId: string;
        /**
         * How this app's bundles are packaged, so the host knows how to load them:
         * - `"umd"` (default when absent) — host loads the UMD bundle (`files.js.umd`)
         *   via the CommonJS `require` shim, resolving shared deps from window globals.
         *   Every existing app keeps working with no change.
         * - `"dual"` — host prefers the ESM bundle (`files.js.esm`) when it has an import
         *   map for the declared `sharedDependencies` contract; falls back to UMD otherwise.
         * - `"esm"` — host loads ESM natively; if it has no matching import map it fails
         *   with an actionable error rather than a bare-specifier resolution crash.
         */
        moduleFormat?: 'umd' | 'esm' | 'dual';
        /**
         * Shared-dependency contract version this bundle was built against, e.g. `"v9"` (SDK 3) or `"v7"` (SDK 2)
         * (see `SHARED_DEPENDENCY_CONTRACT_VERSION`). The host uses it to select a
         * compatible import map for the ESM load path.
         */
        sharedDependencies?: string;
        /**
         * The SmartLinks CSS baseline this bundle relies on, e.g. `"v1"`. A small, frozen,
         * `sl-`-namespaced set of structural helpers the SDK ships and the host guarantees
         * present. Container apps declare it and ship nothing; iframe apps import
         * `@proveanything/smartlinks/baseline.css`. Opt-in and additive. See docs/css-baseline.md.
         */
        cssBaseline?: string;
        /**
         * True if this app reads the host theme tokens (`--sl-color-*`, `--sl-radius-*`,
         * `--sl-font-*`) rather than hardcoding a palette — i.e. it follows the host's brand.
         * Lets a host's app browser show "follows your brand" vs "brings its own look", and turns
         * on the doctor's hardcoded-colour warning. Opt-in. See docs/theme-tokens.md.
         */
        respectsHostTheme?: boolean;
        /**
         * Theme-token contract version this app targets, e.g. `"v1"`. Pairs with
         * `@proveanything/smartlinks/theme.css`. See docs/theme-tokens.md.
         */
        themeTokens?: string;
        /**
         * Per-app namespaced UMD globals (R4.7+), e.g. `{ widgets: "MyAppWidgets" }`.
         * UMD-only: ESM bundles expose their exports through the module namespace and
         * don't need this. Absent → legacy bundle (colliding `window.SmartLinks{Surface}`).
         */
        globals?: Record<string, string>;
        /**
         * SEO configuration for this app.
         * `priority` controls which app's singular fields (title, description, ogImage) win
         * when multiple apps appear on the same page. Default is 0; higher wins.
         */
        seo?: {
            strategy?: 'executor' | string;
            priority?: number;
            contract?: {
                function: string;
                input?: string[];
                timeout?: number;
                responseShape?: Record<string, string>;
            };
        };
    };
    /**
     * Relative path to the admin configuration file (e.g. `"app.admin.json"`).
     * When present, fetch this file to get the full {@link AppAdminConfig}
     * (setup questions, import schema, tunable fields, metrics definitions).
     * Absent when the app has no admin UI.
     */
    admin?: string;
    /**
     * The page a host opens as this app's ADMIN screen, from the app's root: `"admin.html"` or
     * `"index.html"`. Hosts (Studio, the console, Forge's preview) read it instead of guessing.
     * Absent → the host's default: `admin.html` for an installed app, the root page (`index.html`) for a
     * core app. Declare it when that default is wrong — e.g. AuthKit (`core-account`), whose root page
     * is the PUBLIC sign-in screen every site redirects to, and whose admin is `admin.html`.
     */
    adminPage?: string;
    /** Widget bundle definition. Presence means a widget bundle exists for this app. */
    widgets?: AppManifestWidgets;
    /** Container bundle definition. Presence means a container bundle exists. */
    containers?: {
        files: AppManifestFiles;
        components: AppContainerComponent[];
    };
    /**
     * The app's PAGES that a host opens — portal menus (bottom menu, side menus, tabs) and WEBSITES that
     * embed the app (IframeResponder). Use these when one app has several ways in (a list view and a
     * calendar view; book, upcoming bookings, change a booking). A host opens them with its own signed-in
     * session: the page's API calls go through the host, so it acts as the person signed in there.
     * Fixed routes are declared here at build time; dynamic content entries (e.g. CMS pages) are stored
     * separately in `appConfig.linkable` — merge both for the full navigable set.
     * @see DeepLinkEntry
     */
    linkable?: DeepLinkEntry[];
    /**
     * The app's PUBLIC VIEWS — STANDALONE, external screens (display boards, kiosks/TVs, dashboards,
     * public pages) served over the single public bundle, so the platform + Dev Hub can enumerate,
     * preview, and target them. Declares `route` + fixed `set` params + caller `params` per view.
     * NOT portal: no portal wrapper, no host auth/session, no physical-twin context — URL params only.
     * For portal surfaces use `components.*` (where it renders) and `linkable` (portal menu entries).
     * See PublicView + docs/design/public-views.md.
     */
    publicViews?: PublicView[];
    /**
     * The app's ADMIN VIEWS: its admin screens by name, in menu order. They drive the app's own side
     * menu, Studio's workspace menu and the assistant's "open this screen". @see AdminView ·
     * docs/admin-views.md
     */
    adminViews?: AdminView[];
    /**
     * What the app needs before it can do its job. Installing the app turns on what can be turned on
     * (signIn: the standard customer sign-in; crm / products: switched back on); the rest shows in the
     * collection's readiness list (`collections.admin.readiness`). An app that takes money says `payments`:
     * Studio → Payments then lists it. @see AppRequirement
     * @example requires: ["signIn", { need: "crm", optional: true, why: "to keep a customer list" }]
     * @example requires: [{ need: "payments", optional: true, why: "to charge for tickets" }]
     */
    requires?: AppRequirement[];
    /**
     * Executor bundle declaration. Present when the app ships a programmatic executor
     * for AI-driven configuration, server-side SEO, and LLM content generation.
     * @see AppManifestExecutor
     */
    executor?: AppManifestExecutor;
    /**
     * Server functions ("edge functions") this app deploys into SmartLinks —
     * arbitrary server-side code triggered by http, events, or cron, each running
     * with a declared authority + least-privilege capabilities.
     * @see AppManifestFunctions
     */
    functions?: AppManifestFunctions;
    /**
     * SmartLinks Realtime: the live channels this app uses, with who may listen and who may send
     * (docs/realtime.md). Only declared channels exist — anything else is refused.
     * ```json
     * "realtime": { "channels": [ { "name": "draw", "subscribe": "public", "publish": "admin" } ] }
     * ```
     */
    realtime?: {
        channels?: RealtimeChannelDeclaration[];
        /**
         * Who hears changes to what this app works on (`realtime.onStaffChange`: its work orders, the
         * containers and stock it moves), as user group keys. Absent: every user group the app's server
         * functions are limited to. `[]`: nobody but collection admins.
         */
        staff?: string[];
    };
    /**
     * Cards this app adds to the collection's dashboard in Studio. A `data` card names an ADMIN server
     * function returning an `AdminCardPayload`; Studio draws it, from a cache, recomputing only when
     * something in `refresh.on` changed. @see AdminCardDeclaration · docs/admin-cards.md
     *
     * ```json
     * "adminCards": { "cards": [
     *   { "id": "unanswered", "title": "FAQ", "function": "cardUnanswered", "sizes": ["small", "medium"],
     *     "refresh": { "on": ["records:question"], "maxAge": "1d" } }
     * ] }
     * ```
     */
    adminCards?: AppManifestAdminCards;
    /**
     * The number, or exclamation mark, on this app's icon in Studio's menu: an ADMIN server function that
     * counts what is waiting and returns a `MenuMark`. @see MenuMarkDeclaration · docs/menu-marks.md
     *
     * ```json
     * "menuMark": { "function": "menuMark", "refresh": { "on": ["bookings"], "maxAge": "1h" } }
     * ```
     */
    menuMark?: MenuMarkDeclaration;
    /**
     * What this app adds beside a conversation in Messages' Inbox: panels (an ADMIN server function
     * returning an `AdminCardPayload`, drawn by Messages), actions (open one of the app's admin views with
     * the conversation) and a reply suggester. @see AppManifestConversations · docs/conversation-extensions.md
     *
     * ```json
     * "conversations": {
     *   "panels": [{ "id": "warranties", "title": "Warranties", "function": "panelWarranties", "when": { "contact": true } }],
     *   "actions": [{ "id": "make-case", "label": "Make a case", "view": "case.new", "icon": "briefcase" }],
     *   "suggestReply": { "function": "suggestReply" }
     * }
     * ```
     */
    conversations?: AppManifestConversations;
    /**
     * What this app shows about a PERSON, on the CRM's contact page and beside their emails in Messages: an
     * ADMIN server function returning an `AdminCardPayload`. @see PersonPanelDeclaration · docs/person-panels.md
     *
     * ```json
     * "panels": [{ "id": "bookings", "title": "Bookings", "on": "contact", "function": "panelBookings" }]
     * ```
     */
    panels?: PersonPanelDeclaration[];
    /**
     * The app's public data model: its data types, how each is stored, fields, examples and read
     * recipes. Required for `headless`. @see AppDataDeclaration · docs/headless-providers.md
     */
    data?: AppDataDeclaration;
    /**
     * Opt-in: other sites and apps may install this app and use its content (a headless content
     * provider). Validated by `smartlinks-headless`. @see AppHeadlessDeclaration
     */
    headless?: AppHeadlessDeclaration;
    /**
     * This app is an integration CONNECTOR for one external provider (Syndigo, OneWorldSync, …): the
     * integrations console lists it, draws its connect form and settings, and the integration engine
     * calls its server functions to test, describe, sample, shape, serialize, send and fetch. The
     * customer's mapping is NOT the connector's job: core maps between the connector's provider-neutral
     * documents and SmartLinks (docs/connectors.md).
     * @see AppConnectorDeclaration · docs/connectors.md
     */
    connector?: AppConnectorDeclaration;
    /**
     * What the Studio assistant (the admin's agent) knows about this app: skills and knowledge files
     * shipped with the build and loaded into its box on demand, and an optional page that renders a
     * planned change set. See docs/assistant-apps.md. @see AppAssistantDeclaration
     */
    assistant?: AppAssistantDeclaration;
    /**
     * The app's manual: Markdown pages (and their images) under `public/docs/`, shipped with every
     * release. First-party apps' manuals are published on docs.smartlinks.app straight from the
     * stable release. See docs/app-docs.md. @see AppDocsDeclaration
     */
    docs?: AppDocsDeclaration;
    [key: string]: any;
}
/** Who a manual page is written for. */
export type AppDocsAudience = 'team' | 'admin' | 'customer' | 'developer';
/** One page of an app's manual. */
export interface AppDocsPage {
    /**
     * Path of the Markdown file in the published build, relative to the app's root (`public/` in the
     * project): `docs/index.md`. Images it links with relative paths ship beside it (`docs/images/...`).
     */
    file: string;
    /** Page title, as it appears in the docs menu. */
    title: string;
    /** One sentence: what the page helps with. Used for listings and search results. */
    description?: string;
    /** Who it is for. Default `team` (the staff who use the app). */
    audience?: AppDocsAudience;
}
/** The `docs` block in `app.manifest.json`. */
export interface AppDocsDeclaration {
    /** Pages in reading order. The first one is the manual's front page. */
    pages: AppDocsPage[];
    /** `false` keeps this manual off docs.smartlinks.app (it still ships with the app). Default `true`. */
    listed?: boolean;
}
/** One skill or knowledge file the app ships for the assistant. */
export interface AppAssistantFile {
    /** Short id, unique within the app (`theme`, `pages`, `settings-schema`). */
    name: string;
    /**
     * One line: what it covers and when to reach for it. For a skill this is what the assistant sees
     * before deciding to read the file, so say when it applies ("Changing the Hub's colours, fonts or
     * logo"). A knowledge file's description says what is in it.
     */
    description?: string;
    /**
     * Path of the file in the published build, relative to the app's root (`public/` in the project):
     * `assistant/skills/theme.md`. Markdown for skills; markdown or JSON (a JSON Schema) for knowledge.
     */
    file: string;
}
/** The `assistant` block in `app.manifest.json`. */
export interface AppAssistantDeclaration {
    /**
     * Skills: plain-words procedures for one area of the app's admin side — what the settings mean,
     * which calls read and change them, what a good result looks like, what to check. Several for a big
     * app (identity and theme; pages and navigation; domains and SEO). A skill file may start with
     * YAML frontmatter (`name`, `description`); if it doesn't, these entries supply it.
     */
    skills?: AppAssistantFile[];
    /**
     * Knowledge the skills refer to: the settings schema (generate it from your config types — never
     * by hand), object definitions, worked examples, a glossary. Loaded only when a skill reaches for it.
     */
    knowledge?: AppAssistantFile[];
    /**
     * A page of the app that renders a PLANNED change set over the live config, so the admin can see a
     * change before it is applied. `{id}` is replaced with the change-set id; the page reads
     * `GET /admin/collection/:cid/assistant/changesets/:id/preview` and renders `targets[].after`.
     * Relative to the app's admin surface, e.g. `"/admin/preview?changeSet={id}"`.
     */
    preview?: string;
    /**
     * One line (≤ 200 characters): what this app or site is for. Always in the assistant's view, in the
     * line for this app: "Production manager for a fragrance filling and decorating factory".
     */
    purpose?: string;
    /**
     * What each standard object MEANS in this app ("a work order here is a job"), and whether the
     * assistant may change it directly or only through one of the app's actions. Up to 20. Record types
     * declared in the manifest's `data` block needn't be repeated: the assistant gets their titles and
     * fields from there. @see AssistantObject
     */
    objects?: AssistantObject[];
    /** The business's own terms: `{ "GMP": "the batch manufacturing record printed for each job" }`. Up to 40. */
    words?: Record<string, string>;
    /** How to answer the questions people actually ask. Up to 30. @see AssistantRecipe */
    recipes?: AssistantRecipe[];
}
/**
 * What one standard object means in this app. A SITE may also describe objects other installed apps
 * keep (narrow them with `where: { appId }`); there, what the site says wins over the app's own words.
 */
export interface AssistantObject {
    /** The standard object: `workOrder`, `workOrderStage`, `container`, `stock`, `booking`, `record`, `contact`, `product`, `history`. */
    object: string;
    /**
     * Which ones, with the same filters the SDK takes: `{ appId: "accord-production" }`,
     * `{ containerType: "drum" }`, `{ recordType: "smell-test" }`, `{ "data.event": "christmas-fair" }`.
     */
    where?: Record<string, string | number | boolean>;
    /** What it is here, in a sentence (≤ 300 characters): "A job." */
    means: string;
    /** What its fields hold, where the name doesn't say: `{ "ref": "job number", "data.stage": "the stage shown on screen" }`. Up to 20. */
    fields?: Record<string, string>;
    /**
     * May the assistant change it?
     *  - `direct`: through the API, as a planned change the person applies;
     *  - `actions`: ONLY through one of this app's actions (functions with `agent.tool`), because the
     *    app's rules live in its code (numbering, checks, who is told);
     *  - `none`: never.
     * Absent: nothing is said (the platform's usual rules apply).
     */
    write?: 'direct' | 'actions' | 'none';
}
/** One common question and how to answer it: an object query in plain words, or the action that knows. */
export interface AssistantRecipe {
    /** The question as people ask it (≤ 160 characters): "What's on tomorrow?" */
    question: string;
    /** How to answer (≤ 400 characters): "work order stages of this app planned for that day, by stage; show machine or crew". */
    answer: string;
}
/** One field of a connector's "Connect" form. */
export interface ConnectorConnectionField {
    /** Key in the installation's connection settings (non-secret fields) — `name` for a secret too. */
    name: string;
    label: string;
    description?: string;
    /** Store the value as this app's SECRET of this name (sealed, write-only; the function reads it with
     *  `ctx.secrets.get(secret)`), never in the settings. Declare `secrets:<name>` on the functions. */
    secret?: string;
    required?: boolean;
    /** Input hint for the form. Default 'text'. */
    type?: 'text' | 'url' | 'select' | 'number' | 'boolean';
    options?: Array<{
        value: string;
        label: string;
    }>;
    placeholder?: string;
}
/** A ready-made flow a connector offers ("Products → Syndigo"). */
export interface ConnectorPreset {
    id: string;
    title: string;
    description?: string;
    direction: 'inbound' | 'outbound';
    /** SmartLinks entity: outbound source / inbound target. */
    entity: string;
    /** Defaults for the flow (event types, schedule, mapping, settings…). */
    flow?: Record<string, unknown>;
}
/** A panel the connector contributes to the integrations console (e.g. an API explorer). */
export interface ConnectorPanel {
    id: string;
    title: string;
    /** Exported component name in the app's widgets bundle (manifest `widgets.files`). */
    component: string;
}
/**
 * A named provider operation invoked ON DEMAND (not by the engine): redeem a reward, enrol a member,
 * issue a coupon, raise a ticket, send a receipt. Called by an app function (`ctx.sl.connectors.call`),
 * by the Hub (public route — only `public`, or `member` for a signed-in person) or by the console. The
 * function receives `{ input, installation, caller }` and returns JSON; it runs with the connector's
 * own credentials and is told who asked.
 */
export interface ConnectorAction {
    /** `^[a-zA-Z][a-zA-Z0-9_-]{0,63}$` */
    name: string;
    title?: string;
    description?: string;
    /** This app's server function implementing it. */
    function: string;
    /** Who may invoke it outside functions and the console. Default 'admin'. */
    visibility?: 'admin' | 'member' | 'public';
    /** JSON Schema for `input`; `required` fields are checked before the function runs. */
    input?: Record<string, unknown>;
    /** JSON Schema for the result (documentation; not enforced). */
    output?: Record<string, unknown>;
    /**
     * Offer this action to AI agents as a tool (toolbelt `connectors`), named `<appId>__<name>`.
     * `approval: 'require'` for anything that changes something outside SmartLinks: such actions are held
     * back from agent runs that cannot ask the admin. Visibility still decides who may use it.
     */
    agent?: {
        tool: true;
        approval?: 'auto' | 'require';
        description?: string;
    };
}
/**
 * How a connector's connection signs in. `oauth2`: the admin connects an account ("Connect Xero")
 * instead of pasting a key; `provider` is the sign-in service's integration key (e.g. 'xero',
 * 'hubspot', 'slack'). Connector functions read the access token with `ctx.secrets.get('oauth')`
 * (declare the `secrets:oauth` capability); `ctx.secrets.get('oauth:raw')` gives
 * `{ accessToken, expiresAt, connectionConfig }` for providers that need extra values (Xero's tenant).
 */
export interface ConnectorAuth {
    method: 'oauth2';
    provider: string;
    scopes?: string[];
}
/**
 * The connector contract. Every function named here is one of this app's server functions
 * (manifest `functions.definitions`); the engine calls it with collection authority, capped by the
 * capabilities the function declares. A connector fills in only what it needs.
 *
 * A connector is an ADAPTER: it talks to the provider and converts between the provider's format and
 * a clean, provider-neutral document. Each customer's mapping, routing and rules live in core.
 */
export interface AppConnectorDeclaration {
    /** Stable provider key, e.g. 'syndigo', 'oneworldsync'. */
    provider: string;
    /** Display name of the provider ("1WorldSync"). Defaults to the app name. */
    title?: string;
    directions: Array<'inbound' | 'outbound'>;
    /** SmartLinks entities it maps, e.g. ['product']. */
    entities: string[];
    /**
     * A lookup service (Icecat): records are about products the collection already has, and `recordId` is
     * the path of their SmartLinks product id. SmartLinks fills in what's empty; it never creates a
     * product or overwrites a value.
     */
    enriches?: boolean;
    /** The console's "Connect" form, and how the connection signs in (`auth`; keys when absent). */
    connection?: {
        fields: ConnectorConnectionField[];
        auth?: ConnectorAuth;
    };
    /** Per-installation settings: a JSON Schema the console renders as a form. */
    settings?: Record<string, unknown>;
    /** Ready-made flows; a preset's `flow.config.fieldMappings` is a suggested mapping the customer can edit. */
    presets?: ConnectorPreset[];
    /** Names of this app's server functions implementing each step. */
    functions: {
        /** → ConnectorTestResult. */
        testConnection?: string;
        /** → ConnectorTargetSchema: the provider's fields for THIS customer (the mapper's right-hand side). */
        describeTarget?: string;
        /** → ConnectorRecords: real records for the mapper, the AI assistant and dry runs (inbound). */
        sample?: string;
        /**
         * Inbound: (ConnectorShapeInput) → ConnectorShapeResult. Provider records → provider-neutral
         * documents, the same for every customer (no customer mapping). Deterministic — no AI, network or
         * clock. Omit to hand core the provider records as they are.
         */
        shape?: string;
        /**
         * Outbound: (ConnectorSerializeInput) → ConnectorSerializeResult. Documents core has mapped to this
         * provider's fields (`describeTarget` paths) → the provider's wire format (an envelope, a batch).
         * Deterministic. Omit to send the mapped documents as they are.
         */
        serialize?: string;
        /** (ConnectorSendInput) → ConnectorSendResult. Omit to use a generic transport (HTTP, Event Hub). */
        send?: string;
        /** (ConnectorFetchInput) → ConnectorRecords: inbound pull, one page per call. */
        fetch?: string;
        /**
         * Loyalty / engagement providers: → ConnectorEventsSchema, the event names (and attributes) the
         * provider has registered for this installation. A flow's eventMapping is validated against it when
         * saved, so a mapping that names an unregistered event or breaks a limit is refused with the reason.
         */
        describeEvents?: string;
        /**
         * (ConnectorLookupInput) → ConnectorLookupResult: one identity → member id, tier, points, status.
         * Called by the entitlement check (see docs/entitlements.md) through a cache keyed on an identity
         * hash, for the TTL the collection sets — one call per active person per TTL, never a sync.
         */
        lookup?: string;
    };
    panels?: ConnectorPanel[];
    /** On-demand operations the connector offers (see ConnectorAction). */
    actions?: ConnectorAction[];
    /** Path (under the app's public files) of a guide the AI mapping assistant reads. */
    aiGuide?: string;
    /**
     * Path of the provider's own id in a fetched record (e.g. 'gtin', 'item.id'). Inbound records are
     * landed and matched to SmartLinks entities by it, so a re-import updates rather than duplicates.
     * Default 'id'; a flow can override it with `config.upsert.externalIdPath`.
     */
    recordId?: string;
    /**
     * Requests per second toward the provider, shared by every SmartLinks worker; and, for providers that
     * cap registered events, how many distinct events / attributes per event they accept (a flow's
     * eventMapping is checked against them when saved).
     */
    limits?: {
        requestsPerSecond?: number;
        maxEvents?: number;
        maxAttributes?: number;
    };
}
/**
 * What every connector function receives about the installation it serves. The engine assembles it
 * from the connector app's config on the collection (`connector.connection` / `connector.settings`)
 * with the flow's `config.connector.settings` layered on top.
 */
export interface ConnectorInstallation {
    collectionId: string;
    /** The connector app. */
    appId: string;
    /** The flow being run / configured, when there is one. */
    flowId?: string | null;
    /** Non-secret connection fields (secrets are read with ctx.secrets.get). */
    connection: Record<string, unknown>;
    /** Installation settings, overridden per flow. */
    settings: Record<string, unknown>;
    /** Present when an account is connected (OAuth connectors). Never an id or a token. */
    oauth?: ConnectorOAuthStatus;
}
/** Whether an account is connected to an OAuth connector, and who connected it when. */
export interface ConnectorOAuthStatus {
    connected: boolean;
    /** The sign-in service's integration key, e.g. 'xero'. */
    integration?: string | null;
    connectedAt?: string | null;
    /** Email (or user id) of the admin who connected it. */
    connectedBy?: string | null;
}
export interface ConnectorTestResult {
    ok: boolean;
    /** Shown to the admin: "Connected as …" or what's wrong. */
    message: string;
}
export interface ConnectorTargetField {
    /** Path in the provider payload, e.g. 'attributes.brandName'. */
    path: string;
    label?: string;
    type?: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array';
    required?: boolean;
    description?: string;
    /** Allowed values, when the provider fixes them. */
    enum?: string[];
}
export interface ConnectorTargetSchema {
    fields: ConnectorTargetField[];
}
export interface ConnectorRecords {
    records: Array<Record<string, unknown>>;
    /** Inbound paging: pass back to the next fetch; absent when there's no more. */
    nextCursor?: string | null;
}
/** Inbound: provider records, as fetch / sample returned them. */
export interface ConnectorShapeInput {
    installation: ConnectorInstallation;
    records: Array<Record<string, unknown>>;
}
export interface ConnectorShapeResult {
    /** One provider-neutral document per record, in the same order (null = skip it, with a reason). */
    documents: Array<Record<string, unknown> | null>;
    skipped?: Array<{
        index: number;
        reason: string;
    }>;
}
/**
 * Outbound: documents core has mapped to this provider's fields (keyed by `describeTarget` paths).
 * A deleted SmartLinks entity arrives as `{ id, _deleted: true }`.
 */
export interface ConnectorSerializeInput {
    installation: ConnectorInstallation;
    documents: Array<Record<string, unknown>>;
    /** The SmartLinks record each document came from (same order): its id and name, e.g. for an envelope's own id. */
    entities?: Array<{
        id: string | null;
        name?: string | null;
        deleted?: boolean;
    }>;
    /**
     * Options the flow's mapping carries per target field (keyed by target path), beyond the mapping
     * itself — e.g. { "brand": { "locale": "en-GB", "uom": "kg" } }. Data for the wire format, not mapping logic.
     */
    targetOptions?: Record<string, Record<string, unknown>>;
    /** The event that triggered the run, e.g. 'product.updated' (absent for manual / scheduled runs). */
    eventType?: string;
    /**
     * Flows with `config.fullRecord: true` only: each product's full record (same order as `documents`;
     * null for a deletion): what every installed app knows about it, as one GS1 Web Vocabulary document.
     */
    vocab?: Array<Record<string, unknown> | null>;
    /**
     * With `vocab`: whether the flow has a mapping. When false, `documents` are the SmartLinks products as
     * they are, not provider fields. When true, a mapped field should win over the same field from `vocab`.
     */
    mapped?: boolean;
}
export interface ConnectorSerializeResult {
    /** One provider payload per document, in the same order (null = skip it, with a reason). */
    payloads: Array<unknown | null>;
    skipped?: Array<{
        index: number;
        reason: string;
    }>;
}
export interface ConnectorSendInput {
    installation: ConnectorInstallation;
    payloads: unknown[];
}
export interface ConnectorSendResult {
    results: Array<{
        index: number;
        ok: boolean;
        status?: number;
        error?: string;
        externalId?: string;
        /** Worth retrying? Default: by status (408/425/429/5xx/none yes; other 4xx no). */
        retryable?: boolean;
        /** The provider asked to wait this long before retrying (e.g. its Retry-After). */
        retryAfterSeconds?: number;
    }>;
}
export interface ConnectorFetchInput {
    installation: ConnectorInstallation;
    cursor?: string | null;
    limit?: number;
}
/**
 * One app entry in the collection widgets response.
 */
export interface CollectionAppWidget {
    appId: string;
    manifest: AppManifest;
    /** Widget bundle -- always present (apps without widgets are excluded from the response) */
    widget: AppBundle;
    /** Container bundle -- null when the app has no containers */
    container: AppBundle | null;
    /** URL to the admin configuration JSON -- null when the app has no admin config */
    admin: string | null;
}
/**
 * Response from GET /api/v1/public/collection/:collectionId/app/widgets: the apps are in `items`.
 * It is not paged, so `nextCursor` is always `null`.
 */
export type CollectionWidgetsResult = import('./list.js').ListResult<CollectionAppWidget>;
/**
 * Options for fetching collection widgets
 */
export interface CollectionWidgetsGetOptions {
    /** Bypass server cache and fetch fresh manifests */
    force?: boolean;
}
/**
 * Something an app needs (manifest `requires`):
 * - `signIn` — customers sign in (turned on automatically: the standard sign-in)
 * - `crm` — the customer list (switched back on if off; needs a plan with customers)
 * - `products` — products (switched back on if off)
 * - `claimableItems` — something customers can claim (claim codes, or claiming on scan; not automatic)
 * - `payments` — takes money on the business's SmartLinks Payments account (`payments.*`). Not automatic:
 *   someone connects Stripe in Studio → Payments, which lists the app and what SmartLinks takes from it;
 *   readiness says when it isn't connected. Optional (with a `why`) for an app that can also run free.
 */
export type AppNeed = 'signIn' | 'crm' | 'products' | 'claimableItems' | 'payments';
/** A need, or a need with detail. Optional needs aren't turned on automatically and only warn when missing. */
export type AppRequirement = AppNeed | {
    need: AppNeed;
    optional?: boolean;
    why?: string;
};
