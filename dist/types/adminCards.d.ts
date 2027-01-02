/**
 * Admin cards — what an app contributes to a collection's dashboard in Studio (docs/admin-cards.md).
 *
 * Two kinds, one contract:
 * - **data** (the default, any publisher): the app declares the card and an ADMIN server function that
 *   returns an {@link AdminCardPayload}; Studio draws it. No app code runs in Studio.
 * - **component** (first-party and approved publishers): a React component from the app's
 *   `adminCards` bundle, given the same cached payload as its `data` prop.
 *
 * Fast by construction: Studio loads every card in ONE request, served from a cache. A card is only
 * recomputed when something it declares in `refresh.on` changed (or `refresh.maxAge` passed), in the
 * background, within a time and size budget — so a dashboard never waits on 20 functions.
 */
import type { ListResult } from './list.js';
/** Grid widths on a 12-column dashboard: small 3, medium 6, wide 8, full 12. One column on phones. */
export type AdminCardSize = 'small' | 'medium' | 'wide' | 'full';
/**
 * What a card's data depends on — a change of this kind marks it stale. `records` / `records:<type>`,
 * `bookings` and `cases` are THIS app's own; the rest are the collection's.
 */
export type AdminCardRefreshOn = 'records' | `records:${string}` | 'products' | 'proofs' | 'assets' | 'apps' | 'bookings' | 'cases' | 'collection' | 'settings' | `settings:${string}`;
export interface AdminCardRefresh {
    /** Recompute when any of these change. Leave out only for data that changes without an event. */
    on?: AdminCardRefreshOn[];
    /**
     * The longest a payload is shown before it's recomputed anyway: seconds, or "30m" / "6h" / "2d".
     * Default 6h; minimum 1m. Use it for data with no change event (visits, time-based counts).
     */
    maxAge?: number | string;
}
/** One card an app contributes — `app.manifest.json` → `adminCards.cards[]`. */
export interface AdminCardDeclaration {
    /** Unique within the app: letters, digits, `-` and `_`, up to 40. */
    id: string;
    /** Shown as the card's heading (the payload may override it). */
    title: string;
    /** One line for the "add a card" picker. */
    description?: string;
    /** `data` (default) or `component`. */
    kind?: 'data' | 'component';
    /**
     * The ADMIN http server function that returns this card's {@link AdminCardPayload} (a function
     * declared in `functions.definitions` with `visibility: "admin"`). Required for `data` cards;
     * optional for `component` cards, whose component then gets the payload as `data`.
     */
    function?: string;
    /** `component` cards: the export name in the `adminCards` bundle. */
    component?: string;
    /** Sizes the card supports; the first is its default. Default `["medium"]`. */
    sizes?: AdminCardSize[];
    /** Lower comes first when the collection hasn't arranged its dashboard. Default 100. */
    priority?: number;
    /** Where the card can appear. Only `collection` (the dashboard) today. */
    levels?: Array<'collection'>;
    refresh?: AdminCardRefresh;
}
/**
 * `app.manifest.json` → `menuMark`: the number, or exclamation mark, on this app's icon in Studio's menu.
 * docs/menu-marks.md
 */
export interface MenuMarkDeclaration {
    /** The ADMIN http server function that counts, and returns a {@link MenuMark}. */
    function: string;
    /** When to ask it again, as for a card. */
    refresh?: AdminCardRefresh;
}
/** What a menu mark's function returns. `{}`, or a `count` of 0, shows nothing. */
export interface MenuMark {
    /** How many things are waiting to be done: the red number. */
    count?: number;
    /** Something needs looking at: an exclamation mark, in place of the number. */
    attention?: boolean;
    /** What it says when you point at it: "5 bookings to confirm". Up to 140 letters. */
    text?: string;
}
/** `app.manifest.json` → `adminCards`. */
export interface AppManifestAdminCards {
    cards: AdminCardDeclaration[];
    /** The `adminCards` bundle — only when the app has `component` cards. */
    files?: {
        js: {
            umd: string;
            esm?: string;
        };
        css?: string;
    };
}
/**
 * A button on a card, or an entry in a row's menu. It opens one of the app's screens (`path`), opens a page (`url`),
 * or does something here (`run`): give one of the three.
 */
export interface AdminCardAction {
    label: string;
    /** A path inside this app's admin, e.g. "/enquiries?status=new". */
    path?: string;
    /** An absolute https URL (opens in a new tab). */
    url?: string;
    /**
     * Do something without leaving the page ("Resend ticket"): an id of your own, up to 40 letters, digits, `-`, `_`.
     * The card's own function is called again with `action: { id, input }` ({@link AdminCardActionInput}) and returns
     * the card as it now stands, with an optional `message`. The person is always asked first.
     */
    run?: string;
    /** With `run`: what your function needs to do it, e.g. `{ bookingId }`. At most 1,000 characters as JSON. */
    input?: Record<string, unknown>;
    /** With `run`: the question asked first ("Send the ticket again?"). Default: the label and a question mark. */
    confirm?: string;
    /** It can't be undone, or it costs something: drawn in red. */
    danger?: boolean;
}
/** What a card's function gets as `action` when somebody pressed a button that has `run`. Check it like any request. */
export interface AdminCardActionInput {
    id: string;
    input: Record<string, unknown>;
}
/** What a card or panel action answers: the card as it now stands, and a line for the person who pressed it. */
export interface AdminCardActionResult {
    payload: AdminCardPayload | null;
    message: string | null;
}
/** A small coloured word on a row ("Unpaid"), or a card's status line. */
export interface AdminCardStatus {
    tone: 'ok' | 'attention' | 'neutral' | 'error';
    text: string;
}
/** One row of a card. Every layout uses the same parts; give the ones you have. */
export interface AdminCardItem {
    title: string;
    subtitle?: string;
    /** A short note at the end of the row. An ISO timestamp reads as a short date. */
    meta?: string;
    /** When it is: an ISO timestamp, or a whole day ("2027-01-31"). The `dates` layout draws it as a calendar day. */
    date?: string;
    /** Money or a quantity, as you want it read ("£25.00", "3 left"). */
    amount?: string;
    status?: AdminCardStatus;
    /** An https picture, up to 600 characters. */
    image?: string;
    /** Where the row goes: a path inside this app's admin, or an https page. */
    path?: string;
    url?: string;
    /** The row's "…" menu: at most 4. */
    menu?: AdminCardAction[];
}
/**
 * What a card's function returns. Every field is optional — return the ones the card needs. The host
 * draws them in a fixed, consistent layout; there's no HTML or styling. Max ~16KB as JSON.
 */
export interface AdminCardPayload {
    /** Overrides the declared title (e.g. "3 new enquiries"). */
    title?: string;
    /** The headline number or short value. */
    value?: number | string;
    /** Shown after/under the value ("enquiries this week"). */
    label?: string;
    unit?: string;
    /** Change against a previous period. `good` says whether this direction is good news (for colour). */
    trend?: {
        direction: 'up' | 'down' | 'flat';
        label?: string;
        good?: boolean;
    };
    /** One status line. `attention` and `error` also surface in the To do strip. */
    status?: AdminCardStatus;
    /** Setup or completion progress ("4 of 6 steps"). */
    progress?: {
        done: number;
        total: number;
        label?: string;
    };
    /**
     * A small chart of one thing over time or across a few groups: at most 31 points, oldest first. A label written
     * "2027-01" or "2027-01-31" is drawn as a date in the reader's language.
     */
    chart?: {
        type?: 'bar' | 'line';
        points: Array<{
            label: string;
            value: number;
        }>;
        unit?: string;
    };
    /** Facts, one to a line ("Level: Gold"): at most 8. An ISO date as the value reads as a date. */
    details?: Array<{
        label: string;
        value: string;
    }>;
    /** How `items` are drawn: rows (the default), picture tiles, or rows led by a calendar day. */
    layout?: 'list' | 'pictures' | 'dates';
    /** The rows: at most 12. A list shows up to 5 of them, pictures up to 12; a narrow card shows fewer. */
    items?: AdminCardItem[];
    /** The link under the rows ("See all"), usually your own list filtered to this person. */
    more?: AdminCardAction;
    /** Things that need doing — collected into the dashboard's To do strip. */
    todo?: Array<{
        text: string;
        action?: AdminCardAction;
    }>;
    /** At most two buttons. */
    actions?: AdminCardAction[];
    /** Shown instead of the body when there's nothing yet ("No enquiries yet"). */
    empty?: {
        text: string;
        action?: AdminCardAction;
    };
}
/** What a card's function may return: the card, and after an action a line for the person who pressed the button. */
export type AdminCardAnswer = AdminCardPayload & {
    message?: string;
};
/** How fresh a card's payload is. */
export type AdminCardState = 
/** Up to date. */
'fresh'
/** The last payload, being recomputed in the background (a newer one arrives by realtime). */
 | 'stale'
/** Never computed yet, and not ready in time — it arrives by realtime. */
 | 'pending'
/** The last attempt failed; `payload` is the last good one, if any. */
 | 'error';
/** One card on the dashboard, as `adminCards.admin.list` returns it — in display order. */
export interface AdminCard {
    /** `<appId>:<cardId>` — the key used in the layout. */
    key: string;
    /** The contributing app, or `platform` for Studio's own cards (products, contacts, visitors). */
    appId: string;
    cardId: string;
    title: string;
    description?: string;
    kind: 'data' | 'component';
    sizes: AdminCardSize[];
    /** The size to draw it at (the layout's choice, else the card's default). */
    size: AdminCardSize;
    priority: number;
    state: AdminCardState;
    payload: AdminCardPayload | null;
    /** When `payload` was computed (ms since epoch). */
    computedAt: number | null;
    /** Why the last attempt failed (state `error`). */
    error?: string;
    /** `component` cards: the bundle to load and the export to mount. */
    component?: {
        name: string;
        files: NonNullable<AppManifestAdminCards['files']>;
    };
}
/**
 * A collection's dashboard layout — the `studioHome` settings group. Owned by the collection (every
 * admin sees the same dashboard). Cards not listed follow, by priority; installed apps' new cards
 * appear on their own; cards of uninstalled apps drop out.
 */
export interface StudioHomeLayout {
    version: 1;
    cards: Array<{
        key: string;
        size?: AdminCardSize;
        hidden?: boolean;
    }>;
}
/**
 * `adminCards.admin.list` → the whole dashboard in one call: the cards to show are in `items`, in display
 * order. It is not paged, so `nextCursor` is always `null`.
 */
export interface AdminCardsResult extends ListResult<AdminCard> {
    /** Cards the layout hides (for the "add a card" picker). */
    hidden: AdminCard[];
    layout: StudioHomeLayout | null;
}
