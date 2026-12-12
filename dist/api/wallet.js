import { request, post, patch } from "../http.js";
import { listQuery } from "../list.js";
/**
 * Wallet passes: an event ticket, booking, membership card or loyalty card in the person's Apple Wallet or
 * Google Wallet, branded from the site (docs/wallet-passes.md).
 *
 * - In a page: `walletPasses.addLinks(collectionId, ref)` gives the signed-in person "Add to Wallet" links for their own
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
     * const { pass } = await walletPasses.addLinks('coll_123', { type: 'booking', id: booking.id })
     * if (pass.links.apple) appleButton.href = pass.links.apple
     * if (pass.links.google) googleButton.href = pass.links.google
     * ```
     * A guest who booked without signing in passes the booking's edit token instead (`opts.editToken`, returned when
     * they booked). The booking's own emails can also carry `{{ booking.walletLink }}`: a link to an "Add to Wallet"
     * page for that booking that needs no sign-in.
     *
     * @throws `SIGN_IN_REQUIRED`, `NOT_FOUND` (not theirs, or nothing issued yet), `BOOKING_NOT_ACTIVE`, `WALLET_OFF`
     */
    async function addLinks(collectionId, ref, opts) {
        return post(`${pub(collectionId)}/links`, Object.assign({ ref }, ((opts === null || opts === void 0 ? void 0 : opts.editToken) ? { editToken: opts.editToken } : {})));
    }
    walletPasses.addLinks = addLinks;
    /**
     * The signed-in person's active passes on this site, with their links, a page at a time. Page with
     * `limit` (50 unless you say) and `cursor`.
     *
     * @example
     * ```typescript
     * let page = await walletPasses.mine('coll_123')
     * page.items.map((pass) => pass.links.google)
     * while (page.nextCursor) page = await walletPasses.mine('coll_123', { cursor: page.nextCursor })
     * ```
     */
    async function mine(collectionId, options = {}) {
        return request(`${pub(collectionId)}/mine${listQuery(options)}`);
    }
    walletPasses.mine = mine;
    /** Which wallets are switched on (admin). */
    async function status(collectionId) {
        return request(`${adm(collectionId)}/status`);
    }
    walletPasses.status = status;
    /**
     * Passes for one thing (`refType` + `refId`) or one person (`contactId`) (admin), a page at a time.
     * Page with `limit` (50 unless you say) and `cursor`. Voided passes are left out unless
     * `includeVoided` is true.
     *
     * @example
     * ```typescript
     * let page = await walletPasses.list('coll_123', { refType: 'event', refId: eventId, limit: 50 })
     * page.items // WalletPass[]
     * while (page.nextCursor) page = await walletPasses.list('coll_123', { refType: 'event', refId: eventId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    async function list(collectionId, query) {
        return request(`${adm(collectionId)}/passes${listQuery(query)}`);
    }
    walletPasses.list = list;
    /** One pass, with its links (admin). */
    async function get(collectionId, passId) {
        return request(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}`);
    }
    walletPasses.get = get;
    /**
     * The pass whose QR this is, for checking a ticket at the door (admin). `valid` is false for a voided pass.
     *
     * @example
     * ```typescript
     * const { pass, valid } = await walletPasses.byCode('coll_123', scannedValue)
     * ```
     */
    async function byCode(collectionId, code) {
        return request(`${adm(collectionId)}/code/${encodeURIComponent(code)}`);
    }
    walletPasses.byCode = byCode;
    /** Issue a pass (admin). Issuing again for the same thing, person and kind changes the existing pass. */
    async function issue(collectionId, input) {
        return post(`${adm(collectionId)}/passes`, input);
    }
    walletPasses.issue = issue;
    /** Change what a pass shows; both wallets follow (admin). */
    async function update(collectionId, passId, fields) {
        return patch(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}`, fields);
    }
    walletPasses.update = update;
    /** The pass no longer counts: shown as void on the phone (admin). */
    async function voidPass(collectionId, passId, reason) {
        return post(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}/void`, { reason });
    }
    walletPasses.voidPass = voidPass;
    /**
     * The same lock-screen message on every active pass for one thing, e.g. everyone holding a ticket for an event
     * (admin).
     *
     * @example
     * ```typescript
     * await walletPasses.messageAll('coll_123', { type: 'event', id: eventId }, { header: 'Doors open', body: 'Doors open at 7pm' })
     * ```
     */
    async function messageAll(collectionId, ref, msg) {
        return post(`${adm(collectionId)}/message`, Object.assign({ ref }, msg));
    }
    walletPasses.messageAll = messageAll;
    /** A lock-screen message on the pass (admin). */
    async function message(collectionId, passId, msg) {
        return post(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}/message`, msg);
    }
    walletPasses.message = message;
})(walletPasses || (walletPasses = {}));
