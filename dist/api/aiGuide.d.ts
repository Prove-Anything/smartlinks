import { startLive, type LiveHandle, type LiveOptions, type LiveState, type LiveToolHandler, type LiveMintReply, type LiveEvent } from '../live.js';
export type GuideSurface = 'portal' | 'hub';
/** What a page may know about a business's guide before starting one. */
export interface GuideInfo {
    enabled: boolean;
    name?: string;
    modes?: {
        voice: boolean;
        text: boolean;
        start: 'voice' | 'text';
    };
    suggestions?: string[];
    handoff?: {
        kind: 'email' | 'phone' | 'url';
        value: string;
    } | null;
}
/** What is on the visitor's screen, in words. */
export interface ScreenContent {
    appId?: string | null;
    title?: string | null;
    content?: string | null;
}
/** Where the visitor is: the app on screen and the page in it (as the host's deep link). */
export interface GuideWhere {
    appId?: string | null;
    path?: string | null;
    params?: Record<string, string>;
}
/** A page the guide opened (the host moves the app there). */
export interface GuideNavigate {
    appId: string;
    path: string;
    params?: Record<string, string>;
}
/**
 * Something the guide wants to do for a signed-in visitor that changes something (cancel an order, book a
 * slot). The words are the app's, with the visitor's own values: show them with Yes and No.
 */
export interface GuideConfirm {
    title: string;
}
/**
 * The guide's message to a person at the business, for the visitor to check and send. needEmail: the
 * business has no email address for them yet, so ask for one (a reply comes by email).
 */
export interface GuideHandOver {
    summary: string;
    needEmail: boolean;
}
/** What happened when the visitor answered a card. */
export interface GuideCardResult {
    ok: boolean;
    /** Why it didn't work, in plain words (English). */
    message?: string;
    /**
     * After a hand-over: a person at the business can answer in this chat. Open it with
     * ai.guide.teamChat(handle.session(), { collectionId, onMessages }).
     */
    chat?: boolean;
}
/** One turn of the chat with the guide, as the page showed it (sent with a hand-over). */
export interface GuideTurn {
    who: 'visitor' | 'guide';
    text: string;
}
/** One message in the visitor's chat with the business, after a hand-over. */
export interface GuideTeamMessage {
    id: string;
    /** you: the visitor; team: a person at the business; guide: the guide, earlier in the chat. */
    who: 'you' | 'team' | 'guide';
    text: string;
    /** An answer that went another way, because the chat wasn't open then (e.g. 'email'). */
    by?: string;
    /** Only the start of a long email: the whole of it is in their inbox. */
    cut?: boolean;
    /** The chat with the guide before the hand-over (a page that showed it already can leave it out). */
    earlier?: boolean;
    at: string;
}
export interface GuideTeamChatOptions {
    collectionId: string;
    /** The whole chat, each time something is new (oldest first). */
    onMessages: (messages: GuideTeamMessage[]) => void;
    /** How often to check when the live stream isn't available, and to keep the chat counted as open. Default 30 s. */
    pollMs?: number;
}
/**
 * The visitor's chat with a person at the business, after a hand-over. While it is open the business's
 * answers come into it at once; once it's closed (close(), or the page left), they go by email instead.
 */
export interface GuideTeamChat {
    sessionId: string;
    messages: () => GuideTeamMessage[];
    send: (text: string) => Promise<GuideCardResult>;
    close: () => void;
}
/** Products the guide found, for the screen: each row can take the visitor there. */
export interface GuideCard {
    title: string;
    rows: Array<{
        title: string;
        detail?: string | null;
        goTo?: string;
    }>;
    more?: number;
}
export interface GuideStartOptions {
    surface: GuideSurface;
    mode?: 'voice' | 'text';
    productId?: string | null;
    proofId?: string | null;
    /** The apps on the visitor's page: the guide reads their pages and may open them. A core app says so. */
    apps?: Array<{
        id: string;
        title: string;
        kind?: 'core' | 'app';
        channel?: string;
    }>;
    /** Where the visitor is when the conversation starts. Later, tell it with handle.note(). */
    where?: GuideWhere;
    /** The visitor's language (e.g. 'fr'); default: theirs as the browser says. */
    language?: string;
    /** What's on screen when the conversation starts. Later, the guide asks with read_screen. */
    screen?: ScreenContent;
    /** Read the screen now (the guide's read_screen tool). Default: ask the app on screen (ai.content.request). */
    readScreen?: () => Promise<ScreenContent | null> | ScreenContent | null;
    /** Open one of the business's apps at its start (the guide's show_app tool). */
    showApp?: (appId: string) => Promise<void> | void;
    /** Open a page of an app (the guide's open_page tool: SmartLinks resolves the page's address). */
    openPage?: (to: GuideNavigate) => Promise<void> | void;
    /** Go to another product's page (the guide's go_to tool). */
    goTo?: (productId: string) => Promise<void> | void;
    /** Products the guide found, to show (each row can call goTo). */
    onShow?: (card: GuideCard) => void;
    /** Show how to reach a person (the guide's offer_person tool). */
    offerPerson?: (handoff: GuideInfo['handoff']) => Promise<void> | void;
    /**
     * Show a confirmation for something the guide would do for a signed-in visitor (a customer tool that
     * changes something). Call yes() when they tap Yes, no() for No: the guide is told either way. Without
     * this, the guide isn't offered tools that need a confirmation.
     */
    onConfirm?: (card: GuideConfirm, answer: {
        yes: () => Promise<GuideCardResult>;
        no: () => void;
    }) => void;
    /**
     * Show the guide's message to a person for the visitor to check and send (the business's hand-over is
     * "Send to the inbox"). Call send() with what they send. Without this, the guide doesn't offer it.
     */
    onHandOver?: (form: GuideHandOver, send: (input: {
        message: string;
        email?: string;
        name?: string;
        transcript?: GuideTurn[];
    }) => Promise<GuideCardResult>) => void;
    onState?: (s: LiveState) => void;
    onCaption?: (text: string) => void;
    onReply?: (text: string) => void;
    onError?: (message: string) => void;
    /** The visitor turned the microphone off or on (handle.mute / unmute). */
    onMuted?: (muted: boolean) => void;
}
export declare namespace guide {
    /** Is the guide on for this surface, and how does it present itself? */
    function get(params: {
        collectionId: string;
        surface?: GuideSurface;
    }): Promise<GuideInfo>;
    /** Start a live conversation with the guide. Resolves once connected; the handle pauses, stops, sends text. */
    function start(params: {
        collectionId: string;
    } & GuideStartOptions): Promise<LiveHandle>;
    /**
     * After a hand-over: the visitor's chat with a person at the business (null if this conversation wasn't
     * handed over). Keep the session id (handle.session()) to open it again after the page reloads.
     */
    function teamChat(sessionId: string, options: GuideTeamChatOptions): Promise<GuideTeamChat | null>;
}
export type ContentHandler = (ctx: {
    reason?: string;
}) => Promise<ScreenContent | null> | ScreenContent | null;
export declare namespace content {
    /**
     * An app says what its screen shows, in words (an exhibit's text, a recipe, a form's purpose). Called
     * whenever an assistant needs it. Works in an iframe (the host asks by message) and in the same page
     * (a direct component). Returns a function that stops providing.
     */
    function provide(handler: ContentHandler): () => void;
    /**
     * A host asks what the app on screen shows: an app in an iframe (pass its window as `frame`), or apps in
     * this page that called `provide`. Resolves null if nothing answers within the time.
     */
    function request(options?: {
        frame?: Window | null;
        reason?: string;
        timeoutMs?: number;
    }): Promise<ScreenContent | null>;
}
export { startLive };
export type { LiveHandle, LiveState, LiveOptions, LiveToolHandler, LiveMintReply, LiveEvent };
