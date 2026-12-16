/** The code of the error a function only the admin side has gives someone who isn't an admin. */
export declare const ADMIN_REQUIRED = "ADMIN_REQUIRED";
export declare function pickAdmin<A extends object, P extends object>(where: string, isAdmin: boolean, admin: A, pub: P): A | P;
