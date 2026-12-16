import type { WalletPass, WalletPassRef, WalletPassSummary, WalletPassContent, IssueWalletPassRequest } from "../types/wallet.js";
import type { ListResult, ListOptions } from "../types/list.js";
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
export declare namespace walletPasses {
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
    function addLinks(params: {
        collectionId: string;
        ref: WalletPassRef;
    } & {
        editToken?: string;
    }): Promise<{
        ok: true;
        pass: WalletPassSummary;
    }>;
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
    function mine(params: {
        collectionId: string;
    } & ListOptions): Promise<ListResult<WalletPassSummary>>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /** Which wallets are switched on (admin). */
        function status(params: {
            collectionId: string;
        }): Promise<{
            ok: true;
            google: boolean;
            apple: boolean;
        }>;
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
        function list(params: {
            collectionId: string;
        } & (ListOptions & {
            refType?: string;
            refId?: string;
            contactId?: string;
            includeVoided?: boolean;
        })): Promise<ListResult<WalletPass>>;
        /** One pass, with its links (admin). */
        function get(passId: string, params: {
            collectionId: string;
        }): Promise<{
            ok: true;
            pass: WalletPass;
        }>;
        /**
         * The pass whose QR this is, for checking a ticket at the door (admin). `valid` is false for a voided pass.
         *
         * @example
         * ```typescript
         * const { pass, valid } = await walletPasses.admin.byCode(scannedValue, { collectionId: 'coll_123' })
         * ```
         */
        function byCode(code: string, params: {
            collectionId: string;
        }): Promise<{
            ok: true;
            pass: WalletPass;
            valid: boolean;
        }>;
        /** Issue a pass (admin). Issuing again for the same thing, person and kind changes the existing pass. */
        function issue(params: {
            collectionId: string;
        } & IssueWalletPassRequest): Promise<{
            ok: true;
            pass: WalletPass;
        }>;
        /** Change what a pass shows; both wallets follow (admin). */
        function update(passId: string, params: {
            collectionId: string;
        } & Partial<Omit<WalletPassContent, "kind">>): Promise<{
            ok: true;
            pass: WalletPass;
        }>;
        /** The pass no longer counts: shown as void on the phone (admin). */
        function voidPass(passId: string, params: {
            collectionId: string;
            reason?: string;
        }): Promise<{
            ok: true;
            pass: WalletPass;
        }>;
        /**
         * The same lock-screen message on every active pass for one thing, e.g. everyone holding a ticket for an event
         * (admin).
         *
         * @example
         * ```typescript
         * await walletPasses.admin.messageAll({ collectionId: 'coll_123', ref: { type: 'event', id: eventId }, header: 'Doors open', body: 'Doors open at 7pm' })
         * ```
         */
        function messageAll(params: {
            collectionId: string;
            ref: WalletPassRef;
        } & {
            header?: string;
            body: string;
        }): Promise<{
            ok: true;
            passes: number;
            sent: number;
        }>;
        /** A lock-screen message on the pass (admin). */
        function message(passId: string, params: {
            collectionId: string;
        } & {
            header?: string;
            body: string;
        }): Promise<{
            ok: true;
            sent: boolean;
            pass: WalletPass;
        }>;
    }
}
