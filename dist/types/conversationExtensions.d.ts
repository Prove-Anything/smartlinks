/**
 * Conversation extensions — what an app adds beside a conversation in Messages' Inbox
 * (docs/conversation-extensions.md). The conversation stays core: an app adds its own way of working on
 * top (a panel, an action, a suggested reply) and never keeps its own copy of the messages.
 *
 * - **Panels** are drawn by Messages from what the app's ADMIN server function returns: the same
 *   {@link AdminCardPayload} as a dashboard card. No app code runs in Messages.
 * - **Actions** open one of the app's admin views with the conversation as params.
 * - **suggestReply** asks the app's function for a reply; a person always reads and sends it.
 */
import type { AdminCardActionInput, AdminCardItem, AdminCardPayload } from './adminCards.js';
/** The channels a conversation can be on. `chat` is a website chat handed to the team. */
export type ConversationExtensionChannel = 'email' | 'sms' | 'whatsapp' | 'chat';
/** Keeps an extension to the conversations it is for. Every condition given must hold. */
export interface ConversationExtensionWhen {
    /** Only on these channels. */
    channels?: ConversationExtensionChannel[];
    /** Only when the person is a contact (someone who wrote in and isn't one yet has only an address). */
    contact?: boolean;
    /** Only conversations `about` one of these record types (`about.type`). */
    about?: string[];
}
/** A panel beside the conversation. At most 4 per app. */
export interface ConversationPanelDeclaration {
    /** Unique within the app: letters, digits, `-` and `_`, up to 40. */
    id: string;
    /** The panel's heading ("Warranties"). The payload's `title` may override it. */
    title: string;
    /** The ADMIN http server function that returns the panel's {@link AdminCardPayload}. */
    function: string;
    when?: ConversationExtensionWhen;
}
/** A button beside the conversation that opens one of the app's admin views. At most 3 per app. */
export interface ConversationActionDeclaration {
    id: string;
    /** The button's words: "Make a case". Up to 40 characters. */
    label: string;
    /** One of the app's `adminViews` ids. It is given the conversation as params (see {@link ConversationActionParams}). */
    view?: string;
    /** Or a hash route in the app's admin, used as given. */
    path?: string;
    /** A [Lucide](https://lucide.dev/icons) name, kebab-case. */
    icon?: string;
    when?: ConversationExtensionWhen;
}
/** What an action's view is opened with. Declare the ones it uses in the view's `params`. */
export interface ConversationActionParams {
    conversationId: string;
    contactId?: string;
    aboutType?: string;
    aboutId?: string;
}
/** The app suggests replies: staff ask, the app's function answers with a draft. One per app. */
export interface ConversationReplySuggester {
    /** The ADMIN http server function, given a {@link ConversationSuggestRequest}, returning a {@link ConversationSuggestion}. */
    function: string;
    /** The button's words. Default "Suggest a reply". */
    label?: string;
    when?: ConversationExtensionWhen;
}
/** `app.manifest.json` → `conversations`. */
export interface AppManifestConversations {
    panels?: ConversationPanelDeclaration[];
    actions?: ConversationActionDeclaration[];
    suggestReply?: ConversationReplySuggester;
}
/** The conversation as an app's function is told about it: enough to find its own records. */
export interface ConversationForApp {
    id: string;
    contactId: string | null;
    /** Someone who wrote in and isn't a contact yet: the address they wrote from. */
    address: string | null;
    inboxId: string | null;
    channel: ConversationExtensionChannel | null;
    subject: string | null;
    status: 'open' | 'snoozed' | 'closed' | 'spam';
    /** The record the conversation is about, when it has one. */
    about: {
        type: string;
        id: string;
        appId?: string;
    } | null;
    links: Array<{
        type: string;
        id: string;
        appId?: string;
    }>;
}
/** The body a panel function is called with (POST). It returns an {@link AdminCardPayload}. */
export interface ConversationPanelRequest {
    panel: string;
    conversation: ConversationForApp;
    /** Somebody pressed a button that has `run`. Do it, then return the panel as it now stands. */
    action?: AdminCardActionInput;
}
/** What a panel function returns: a dashboard card's payload. Paths are paths in the app's own admin. */
export type ConversationPanelPayload = AdminCardPayload;
/** One turn of the thread, oldest first. Notes for the team are left out. */
export interface ConversationTurn {
    direction: 'in' | 'out';
    /** customer: they wrote it. business: someone at the business. assistant: the inbox's assistant. */
    from: 'customer' | 'business' | 'assistant';
    channel: string;
    subject?: string;
    text: string;
    at: string | null;
}
/** The body a reply suggester is called with (POST): the conversation and its last 20 turns. */
export interface ConversationSuggestRequest {
    conversation: ConversationForApp;
    thread: ConversationTurn[];
}
/** What a reply suggester returns. */
export interface ConversationSuggestion {
    /** The reply, Markdown as Messages' composer writes it (bold, italics, links, lists). Required. */
    text: string;
    /** Where it came from, shown under it. At most 10. */
    sources?: Array<{
        title: string;
        url?: string;
    }>;
    /** One sentence for the staff: why this reply. */
    why?: string;
    /** True when a person must look at it before anything is promised. */
    needsPerson?: boolean;
}
/**
 * `app.manifest.json` → `panels`: what this app shows about a person, wherever they are shown. Declared once;
 * the CRM's contact page and Messages (beside their emails) both draw it. At most 2 per app. docs/person-panels.md
 */
export interface PersonPanelDeclaration {
    /** Unique within the app: letters, digits, `-` and `_`, up to 40. */
    id: string;
    /** The panel's heading ("Bookings"). The payload's `title` may override it. */
    title: string;
    /** What it is about. `contact` is the only one today. */
    on: 'contact' | 'contact'[];
    /** The ADMIN http server function that returns the panel's {@link AdminCardPayload}. */
    function: string;
    /**
     * Also give the panel a tab of its own on the customer's page, with the whole list: `true`, or a short title for the
     * tab ("Classes"). The function is then called with
     * `list` too, and answers a {@link PersonPanelListPage}.
     */
    tab?: boolean | string;
}
/** The body a person panel's function is called with (POST). It returns an {@link AdminCardPayload}. */
export interface PersonPanelRequest {
    panel: string;
    /** The person. `userId` is their sign-in, when they have one. */
    contact: {
        id: string;
        userId: string | null;
    };
    /** The conversation open beside the panel in Messages; null on the contact page. */
    conversation: ConversationForApp | null;
    /** Somebody pressed a button that has `run`. Do it, then return the panel as it now stands. */
    action?: AdminCardActionInput;
    /** The panel's tab is open: return this page of the whole list, a {@link PersonPanelListPage}. */
    list?: {
        limit: number;
        cursor: string | null;
    };
}
/** One page of a panel's whole list: rows as a card has them. `nextCursor` comes back as `list.cursor`; null or left out at the end. */
export interface PersonPanelListPage {
    items: AdminCardItem[];
    nextCursor?: string | null;
}
/** One panel as a screen receives it: `payload`, or the `problem` that stopped it. */
export interface PersonPanel {
    appId: string;
    id: string;
    title: string;
    /** The title of its tab, when it has one: read the whole list with the `…/panels/:appId/:panelId/items` route. */
    tab?: string;
    payload?: AdminCardPayload;
    problem?: 'slow' | 'failed';
}
