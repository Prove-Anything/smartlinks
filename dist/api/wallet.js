var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
import { checkArgs } from "../args.js";
import { request, post, patch } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Wallet passes: an event ticket, booking, membership card or loyalty card in the person's Apple Wallet or
 * Google Wallet, branded from the site (docs/wallet-passes.md).
 *
 * - In a page: `walletPasses.addLinks({ collectionId, ref })` gives the signed-in person "Add to Wallet" links for their own
 *   booking (`{ type: 'booking', id }`), their membership card (`{ type: 'contact', id: 'me' }`), or a pass your app
 *   already issued them.
 * - In a server function: `ctx.sl.walletPasses.issue / update / void / message` (needs `sl:walletPasses:write`). Passes follow
 *   their booking: a move changes the date on the pass, a cancellation voids it.
 * - Admin: list, look up by QR code at the door, issue, change, void, message.
 */
export var walletPasses;
(function (walletPasses) {
    const pub = (collectionId) => `/public/collection/${encodeURIComponent(collectionId)}/wallet`;
    const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/wallet`;
    /**
     * "Add to Wallet" links for the signed-in person's pass about `ref` (made on first ask for a booking or a
     * membership card).
     *
     * @example
     * ```typescript
     * const { pass } = await walletPasses.addLinks({ collectionId: 'coll_123', ref: { type: 'booking', id: booking.id } })
     * if (pass.links.apple) appleButton.href = pass.links.apple
     * if (pass.links.google) googleButton.href = pass.links.google
     * ```
     * A guest who booked without signing in passes the booking's edit token instead (`opts.editToken`, returned when
     * they booked). The booking's own emails can also carry `{{ booking.walletLink }}`: a link to an "Add to Wallet"
     * page for that booking that needs no sign-in.
     *
     * @throws `SIGN_IN_REQUIRED`, `NOT_FOUND` (not theirs, or nothing issued yet), `BOOKING_NOT_ACTIVE`, `WALLET_OFF`
     */
    async function addLinks(params) {
        checkArgs("walletPasses.addLinks({ collectionId, ref, … })", arguments, false);
        const { collectionId, ref } = params, opts = __rest(params, ["collectionId", "ref"]);
        return post(`${pub(collectionId)}/links`, Object.assign({ ref }, ((opts === null || opts === void 0 ? void 0 : opts.editToken) ? { editToken: opts.editToken } : {})));
    }
    walletPasses.addLinks = addLinks;
    /**
     * The signed-in person's active passes on this site, with their links, a page at a time. Page with
     * `limit` (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await walletPasses.mine({ collectionId: 'coll_123' })
     * page.items.map((pass) => pass.links.google)
     * while (page.nextCursor) page = await walletPasses.mine({ collectionId: 'coll_123', cursor: page.nextCursor })
     * ```
     */
    async function mine(params) {
        checkArgs("walletPasses.mine({ collectionId, … })", arguments, false);
        const { collectionId } = params, options = __rest(params, ["collectionId"]);
        return request(`${pub(collectionId)}/mine${listQuery(options)}`);
    }
    walletPasses.mine = mine;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /** Which wallets are switched on (admin). */
        async function status(params) {
            checkArgs("walletPasses.admin.status({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/status`);
        }
        admin.status = status;
        /**
         * Passes for one thing (`refType` + `refId`) or one person (`contactId`) (admin), a page at a time.
         * Page with `limit` (50 unless you say) and `cursor`. Voided passes are left out unless
         * `includeVoided` is true.
         *
         * @example
         * ```typescript
         * let page = await walletPasses.admin.list({ collectionId: 'coll_123', refType: 'event', refId: eventId, limit: 50 })
         * page.items // WalletPass[]
         * while (page.nextCursor) page = await walletPasses.admin.list({ collectionId: 'coll_123', refType: 'event', refId: eventId, limit: 50, cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("walletPasses.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            return request(`${adm(collectionId)}/passes${listQuery(query)}`);
        }
        admin.list = list;
        /** One pass, with its links (admin). */
        async function get(passId, params) {
            checkArgs("walletPasses.admin.get(passId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}`);
        }
        admin.get = get;
        /**
         * The pass whose QR this is, for checking a ticket at the door (admin). `valid` is false for a voided pass.
         *
         * @example
         * ```typescript
         * const { pass, valid } = await walletPasses.admin.byCode(scannedValue, { collectionId: 'coll_123' })
         * ```
         */
        async function byCode(code, params) {
            checkArgs("walletPasses.admin.byCode(code, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/code/${encodeURIComponent(code)}`);
        }
        admin.byCode = byCode;
        /** Issue a pass (admin). Issuing again for the same thing, person and kind changes the existing pass. */
        async function issue(params) {
            checkArgs("walletPasses.admin.issue({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/passes`, input);
        }
        admin.issue = issue;
        /** Change what a pass shows; both wallets follow (admin). */
        async function update(passId, params) {
            checkArgs("walletPasses.admin.update(passId, { collectionId, … })", arguments, true);
            const { collectionId } = params, fields = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}`, fields);
        }
        admin.update = update;
        /** The pass no longer counts: shown as void on the phone (admin). */
        async function voidPass(passId, params) {
            checkArgs("walletPasses.admin.voidPass(passId, { collectionId, reason })", arguments, true);
            const { collectionId, reason } = params;
            return post(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}/void`, { reason });
        }
        admin.voidPass = voidPass;
        /**
         * The same lock-screen message on every active pass for one thing, e.g. everyone holding a ticket for an event
         * (admin).
         *
         * @example
         * ```typescript
         * await walletPasses.admin.messageAll({ collectionId: 'coll_123', ref: { type: 'event', id: eventId }, header: 'Doors open', body: 'Doors open at 7pm' })
         * ```
         */
        async function messageAll(params) {
            checkArgs("walletPasses.admin.messageAll({ collectionId, ref, … })", arguments, false);
            const { collectionId, ref } = params, msg = __rest(params, ["collectionId", "ref"]);
            return post(`${adm(collectionId)}/message`, Object.assign({ ref }, msg));
        }
        admin.messageAll = messageAll;
        /** A lock-screen message on the pass (admin). */
        async function message(passId, params) {
            checkArgs("walletPasses.admin.message(passId, { collectionId, … })", arguments, true);
            const { collectionId } = params, msg = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}/message`, msg);
        }
        admin.message = message;
    })(admin = walletPasses.admin || (walletPasses.admin = {}));
})(walletPasses || (walletPasses = {}));
