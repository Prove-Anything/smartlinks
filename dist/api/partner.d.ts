import { Partner, PartnerClaimSet, CreatePartnerClaimSetRequest, PartnerTagHit, ClientErrorEvent } from "../types/index.js";
import type { ListResult, ListOptions } from "../types/list.js";
/**
 * Partners: organisations above collections (FanConnect, Zenith Coins, …) that own NFC claim sets and
 * assign their tags into collections their people administer. Partners and their members are set up by
 * SmartLinks staff; these calls are what a partner's people use. Ranges inside a partner's sets:
 * claimSets.ranges.* with scope { partnerId }.
 */
export declare namespace partners {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * The partners you belong to, with your role in each. Returns `{ items, nextCursor }`: the partners are
         * in `items` (empty for everyone else). A page at a time (`limit` and `cursor`; 50 unless you say
         * otherwise).
         *
         * @example
         * ```typescript
         * let page = await partners.admin.list()
         * while (page.nextCursor) page = await partners.admin.list({ cursor: page.nextCursor })
         * ```
         */
        function list(options?: ListOptions): Promise<ListResult<Partner>>;
        /** One partner (owners also see its members). */
        function get(partnerId: string): Promise<Partner>;
        /**
         * The partner's claim sets. Returns `{ items, nextCursor }`: the sets are in `items`. A page at a time
         * (`limit` and `cursor`; 50 unless you say otherwise).
         *
         * @example
         * ```typescript
         * let page = await partners.admin.claimSets(partnerId)
         * while (page.nextCursor) page = await partners.admin.claimSets(partnerId, { cursor: page.nextCursor })
         * ```
         */
        function claimSets(partnerId: string, options?: ListOptions): Promise<ListResult<PartnerClaimSet>>;
        /** One of the partner's claim sets. */
        function getClaimSet(claimSetId: string, params: {
            partnerId: string;
        }): Promise<PartnerClaimSet>;
        /** A new claim set for the partner, on one of its tap domains (owners and admins). */
        function createClaimSet(named: {
            partnerId: string;
        } & CreatePartnerClaimSetRequest): Promise<PartnerClaimSet>;
        /**
         * Find a tag across the partner's sets by its chip UID (8 or 14 hex) or its code (printed or bare).
         * Returns `{ items, nextCursor }`: `items` has one hit for each of the partner's sets the tag is in
         * (usually one; none if the tag isn't the partner's). Never returns keys. A look-up is never paged: every
         * hit comes back in the one answer.
         *
         * @example
         * ```typescript
         * const { items: hits } = await partners.admin.resolveTags({ partnerId, uid: '04A1B2C3D4E5F6' })
         * ```
         */
        function resolveTags(params: {
            partnerId: string;
        } & {
            uid?: string;
            code?: string;
        }): Promise<ListResult<PartnerTagHit>>;
        /**
         * What phones reported about one chip (errors.admin.report with entityType 'tag'), newest first: a tag that
         * failed to program or register, with the host's NFC log in context. For a chip in the partner's sets,
         * or attempts that named one of them. Returns `{ items, nextCursor }`: the latest reports are in
         * `items` (ten unless `limit` says otherwise); `cursor` is the previous page's `nextCursor`.
         *
         * @example
         * ```typescript
         * const { items: attempts } = await partners.admin.tagAttempts({ partnerId, uid: '04A1B2C3D4E5F6', limit: 20 })
         * ```
         */
        function tagAttempts(params: {
            partnerId: string;
            uid: string;
        } & ListOptions): Promise<ListResult<ClientErrorEvent>>;
    }
}
