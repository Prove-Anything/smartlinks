import type { ListResult } from "../types/list.js";
/** A server function's returned value — shape is app-defined, so untyped by default. */
export type FunctionCallResult = any;
export interface FunctionListEntry {
    name: string;
    visibility?: string;
    trigger?: string;
}
/** What `functions.list` returns: the functions are in `items`. A fixed set, so `nextCursor` is always `null`. */
export type FunctionListResponse = ListResult<FunctionListEntry>;
/**
 * Options for a function call.
 * - `appId` scopes resolution to one app (recommended; falls back to the SDK app context).
 * - `channel` runs a specific release ('dev' | 'alpha' | 'beta' | 'stable') instead of the one the
 *   collection has installed — normally left unset (see RELEASE CHANNEL above); `null` forces the
 *   installed release even when the app/host set a channel. The app must be installed on the
 *   collection, restricted to it (e.g. the developer's sandbox), or a platform-approved public app.
 */
export interface FunctionCallOptions {
    appId?: string;
    channel?: string | null;
    /**
     * A badge step-in's token (`badges.stepIn`): the call is made as that person, on this device. Only a
     * public function that declares `signIn: 'named' | 'tap' | 'present'` accepts one.
     */
    stepIn?: string;
}
/**
 * The release channel a call targets, or undefined for "the collection's installed release".
 * A host context `appChannel` can be scoped to ONE app with `appChannelApp` — needed where several
 * apps share a page (Forge's portal preview of a dev component), so only the app under development
 * calls its dev build.
 */
export declare function resolveFunctionChannel(opts?: FunctionCallOptions, appId?: string): string | undefined;
/** The API path a function call goes to (exported for hosts/tests that need the exact URL). */
export declare function functionPath(surface: 'public' | 'admin', collectionId: string, name: string, opts?: FunctionCallOptions): string;
/** Options for {@link functions.siteUrl}. */
export interface FunctionSiteUrlOptions {
    /** Release channel ('dev' | 'alpha' | 'beta' | 'stable'); omit for the collection's installed release. */
    channel?: string;
    /** Sub-path after the function name, e.g. "/orders/123" (the function must declare trigger.path). */
    path?: string;
    /** Query parameters to append. */
    query?: Record<string, string>;
}
/** Call an app's own server functions. */
export declare namespace functions {
    /**
     * The PUBLIC address of an app function on the collection's own site — what you give a third party
     * as a webhook URL, or call from the collection's public pages:
     * `https://<siteHost>/_fn/<appId>[/<channel>]/<name>[/<path>]`.
     * Every HTTP method the function declares works there, with the raw body for signature checks.
     * Pass the collection's `siteHost` (or a custom domain of its site). This address is for public/integration calls; signed-in
     * calls from your app keep using {@link call} / {@link admin.call}, so the user's SmartLinks session
     * never goes to a tenant hostname.
     *
     * @example
     * const col = await SL.collections.get(collectionId)
     * const hookUrl = SL.functions.siteUrl('stripeWebhook', { siteHost: col.siteHost, appId: 'my-shop' })
     * // → https://acme.smartlinks.host/_fn/my-shop/stripeWebhook
     */
    function siteUrl(name: string, params: {
        siteHost: string | null | undefined;
        appId?: string;
    } & FunctionSiteUrlOptions): string;
    /**
     * Call a PUBLIC app server function inline (surface `'public'`).
     * App-scoped: `POST /fn/public/collection/:c/app/:appId/functions/:name`.
     *
     * @example
     * // App calling its own function (appId from initializeApi({ appId })):
     * const { value } = await SL.functions.call<{ value: number }>(collectionId, 'pressCounter')
     * // Or address another app explicitly:
     * await SL.functions.call('pressCounter', { collectionId, appId: 'my-counter-app' })
     */
    function call<T = FunctionCallResult>(name: string, params: {
        collectionId: string;
        body?: Record<string, any>;
    } & FunctionCallOptions): Promise<T>;
    /**
     * List the public functions available for a collection (discovery). Scoped to one app when an
     * appId is given (or set as the SDK app context): `GET /public/collection/:c[/app/:appId]/functions`.
     * Always whole: it takes no `limit` or `cursor`.
     */
    function list(params: {
        collectionId: string;
    } & FunctionCallOptions): Promise<FunctionListResponse>;
    /** The business's server functions: surface `'admin'`, called with an admin session. */
    namespace admin {
        /**
         * Call an ADMIN app server function (surface `'admin'`; requires an admin session).
         * App-scoped: `POST /fn/admin/collection/:c/app/:appId/functions/:name`.
         */
        function call<T = FunctionCallResult>(name: string, params: {
            collectionId: string;
            body?: Record<string, any>;
        } & FunctionCallOptions): Promise<T>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `functions.adminIf(isAdmin).get(…)`. Always admin is `functions.admin.get(…)`; always public is
     * `functions.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof functions;
    function adminIf(isAdmin: boolean): typeof admin | typeof functions;
}
