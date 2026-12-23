import type { ListResult } from "../types/list.js";
import type { SignInEntry, SignInHistoryOptions, StaffSignInHistoryOptions } from "../types/signInHistory.js";
/** When and how people signed in: a person's own history, and the business's view. */
export declare namespace signInHistory {
    /**
     * Your own recent sign-ins, newest first, a page at a time: on every site that uses your login (the shared
     * SmartLinks login), or on this site when it has its own logins. Needs you signed in.
     *
     * @example
     * ```typescript
     * const { items, nextCursor } = await signInHistory.mine({ clientId, limit: 20 })
     * items.map((s) => `${s.at} ${s.methodLabel} ${s.outcome}${s.newDevice ? ' (new device)' : ''}`)
     * ```
     */
    function mine(named: {
        clientId: string;
    } & SignInHistoryOptions): Promise<ListResult<SignInEntry>>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * A contact's sign-ins on this business's own sign-ins (by their login, and failed attempts typed with their
         * email or phone), newest first, a page at a time. Admin.
         */
        function listForContact(named: {
            collectionId: string;
            contactId: string;
        } & SignInHistoryOptions): Promise<ListResult<SignInEntry>>;
        /**
         * The business's staff sign-ins (on its own sign-ins and on SmartLinks Studio), each with `person`, newest
         * first, a page at a time. An audit view: owners and admins only, people only (not agents or service accounts).
         */
        function listStaff(named: {
            collectionId: string;
        } & StaffSignInHistoryOptions): Promise<ListResult<SignInEntry>>;
        /** Platform admins: any person's sign-ins on the shared SmartLinks login, newest first, a page at a time. */
        function listForUser(named: {
            userId: string;
        } & SignInHistoryOptions): Promise<ListResult<SignInEntry>>;
    }
}
