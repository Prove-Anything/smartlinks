import type { AdminPublicAccessView, PublicAccessInput, PublicAccessSetting, PublicAccessView } from "../types/publicAccess.js";
/** Who a business's public API answers, for each kind of its data. */
export declare namespace publicAccess {
    /**
     * The level of every kind of data for this business. Anyone may read it, so a page can tell before it
     * loads anything whether to show sign-in. It never says who is on the team.
     *
     * @example
     * ```typescript
     * const { levels } = await publicAccess.get({ collectionId })
     * if (levels.items !== 'anyone' && levels.items !== 'link' && !signedIn) showSignIn()
     * ```
     */
    function get(named: {
        collectionId: string;
    }): Promise<PublicAccessView>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * The levels, with what only the business sees: the user groups that count as its team, the starting
         * point it last saved, and whether it has saved a choice at all (`saved: false`: every kind is `anyone`).
         */
        function get(named: {
            collectionId: string;
        }): Promise<AdminPublicAccessView>;
        /**
         * Save who the public API answers. The whole setting is stored, every kind written out, and comes
         * back. A level or kind the server doesn't know is refused: 400 `INVALID_PUBLIC_ACCESS`.
         *
         * @example
         * ```typescript
         * // A cask can be scanned and its places opened by id; nobody outside the team can list them.
         * await publicAccess.admin.set({ collectionId, groups: { places: 'link', people: 'team' } })
         * // An internal system: nothing answers the public.
         * await publicAccess.admin.set({ collectionId, preset: 'internal' })
         * ```
         */
        function set(named: {
            collectionId: string;
        } & PublicAccessInput): Promise<PublicAccessSetting>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `publicAccess.adminIf(isAdmin).get(…)`. Always admin is `publicAccess.admin.get(…)`; always public is
     * `publicAccess.get(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof publicAccess;
    function adminIf(isAdmin: boolean): typeof admin | typeof publicAccess;
}
