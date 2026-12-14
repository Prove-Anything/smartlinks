/**
 * What happened: signed in, refused, the first step passed and a second step was asked for, or signed out
 * (a session ended from its own device; `method` is then 'sign_out').
 */
export type SignInOutcome = 'success' | 'failed' | 'second_step' | 'signed_out';
/** How the person signed in. */
export type SignInMethod = 'password' | 'magic_link' | 'phone' | 'whatsapp' | 'google' | 'apple' | 'microsoft' | 'linkedin' | 'email_link' | 'password_reset' | 'second_step' | 'handoff' | 'sign_out' | (string & {});
/** One sign-in attempt. Never a password, code or token. */
export interface SignInEntry {
    id: string;
    /** When (ISO 8601). */
    at: string;
    outcome: SignInOutcome;
    method: SignInMethod;
    /** The method in plain words, e.g. "Password", "Second step (authenticator app)". */
    methodLabel: string;
    /** A little more: the second step's kind (`totp`, `sms`, `email`, `recovery_code`), or `sign_up`. */
    detail: string | null;
    /** A failure's code, e.g. `INVALID_CREDENTIALS`; null otherwise. */
    reason: string | null;
    /** Why, in plain words ("Wrong email or password", "Asked for a second step"); null for a success. */
    reasonLabel: string | null;
    /** The name of the site (or "SmartLinks Studio") signed in to. */
    site: string | null;
    /** A short device summary, e.g. "Chrome on Windows", "App on iPhone". */
    device: string | null;
    ip: string | null;
    /** ISO 3166-1 alpha-2 country code, e.g. "GB". */
    country: string | null;
    city: string | null;
    /** `tor`, `relay` (iCloud Private Relay) or `hosting` when the network is one of those; null otherwise. */
    network: 'tor' | 'relay' | 'hosting' | null;
    /** A device not used in the last year? null when there was nothing earlier to compare with. */
    newDevice: boolean | null;
    /** A country not signed in from in the last year? null when there was nothing earlier to compare with. */
    newPlace: boolean | null;
    /** Staff view only: who. */
    person?: SignInPerson | null;
}
/** A member of a business's staff, in its staff sign-ins view. */
export interface SignInPerson {
    uid: string;
    name: string | null;
    email: string | null;
    /** Their access to the business: Owner, Admin or User. */
    access: string;
}
/** One page of entries, newest first. Pass `nextCursor` back as `cursor` for the next page (null at the end). */
export interface SignInHistoryPage {
    items: SignInEntry[];
    nextCursor: string | null;
}
/** Paging and filters for a sign-in history list. */
export interface SignInHistoryParams {
    /** Up to 100; default 25. */
    limit?: number;
    /** The previous page's `nextCursor`. */
    cursor?: string;
    outcome?: SignInOutcome;
}
/** Staff view: optionally one person. */
export interface StaffSignInHistoryParams extends SignInHistoryParams {
    userId?: string;
}
