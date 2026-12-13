import type { SignInHistoryPage, SignInHistoryParams, StaffSignInHistoryParams } from "../types/signInHistory.js";
export declare namespace signInHistory {
    /**
     * Your own recent sign-ins, newest first: on every site that uses your login (the shared SmartLinks login),
     * or on this site when it has its own logins. Needs you signed in. GET /authkit/:clientId/account/sign-ins
     */
    function mine(clientId: string, params?: SignInHistoryParams): Promise<SignInHistoryPage>;
    /**
     * A contact's sign-ins on this business's own sign-ins (by their login, and failed attempts typed with
     * their email or phone). Admin. GET /admin/collection/:collectionId/contacts/:contactId/sign-ins
     */
    function contact(collectionId: string, contactId: string, params?: SignInHistoryParams): Promise<SignInHistoryPage>;
    /**
     * The business's staff sign-ins — on its own sign-ins and on SmartLinks Studio — each with `person`. An
     * audit view: owners and admins only, people only (not agents or service accounts).
     * GET /admin/collection/:collectionId/sign-ins/staff
     */
    function staff(collectionId: string, params?: StaffSignInHistoryParams): Promise<SignInHistoryPage>;
    /** Platform admins: any person's sign-ins on the shared SmartLinks login. GET /platform/sign-ins */
    function platform(userId: string, params?: SignInHistoryParams): Promise<SignInHistoryPage>;
}
