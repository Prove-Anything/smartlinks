/**
 * `x.adminIf(isAdmin)`: a namespace's admin functions or its public ones, chosen by the `isAdmin` the host
 * passed in. For screens that serve staff and visitors alike. It makes no request and keeps nothing: it hands
 * back `x.admin` or `x`, and the call after it is the same as calling that directly.
 *
 *   x.get(…)                  always public
 *   x.admin.get(…)            always admin: it fails for someone who isn't
 *   x.adminIf(isAdmin).get(…) admin when isAdmin is true, public when it is false
 *
 * Only functions both have can be called through it: the types allow no other. Where the types aren't
 * checked, a function that only `x.admin` has is refused for someone who isn't an admin, the way the API
 * would refuse it (a `SmartlinksApiError`, status 403, code `ADMIN_REQUIRED`), and nothing is sent.
 * A fixed choice is written directly (`x.admin.get`, or the plain `x.get`), never as `adminIf(true)` or
 * `adminIf(false)`. See docs/conventions.md.
 */
import { SmartlinksApiError } from './types/error.js';
/** The code of the error a function only the admin side has gives someone who isn't an admin. */
export const ADMIN_REQUIRED = 'ADMIN_REQUIRED';
// The public functions, with every function only the admin side has refused by name. One per namespace.
const guarded = new WeakMap();
function publicOnly(where, admin, pub) {
    let view = guarded.get(pub);
    if (view)
        return view;
    view = new Proxy(pub, {
        get(target, prop) {
            if (typeof prop !== 'string' || prop in target)
                return target[prop];
            const twin = admin[prop];
            if (typeof twin !== 'function')
                return undefined;
            const name = `${where}.admin.${prop}`;
            const refuse = () => {
                const message = `${name} needs an admin sign-in, and ${where}.adminIf(isAdmin) was given false. Nothing was sent. ` +
                    `Only the admin side has this function: offer it to an admin only, and call it as ${name}(…).`;
                return new SmartlinksApiError(message, 403, { code: 403, errorCode: ADMIN_REQUIRED, message, details: { function: name, sent: false } });
            };
            // Fails the way the call itself would: a call that answers with a promise rejects, any other throws.
            return twin.constructor && twin.constructor.name === 'AsyncFunction'
                ? () => Promise.reject(refuse())
                : () => { throw refuse(); };
        },
    });
    guarded.set(pub, view);
    return view;
}
export function pickAdmin(where, isAdmin, admin, pub) {
    if (typeof isAdmin !== 'boolean') {
        throw new TypeError(`${where}.adminIf(isAdmin) takes true or false: the isAdmin the host passed in. It was given ${isAdmin === null ? 'null' : typeof isAdmin}. For a call that is always admin, use ${where}.admin.<function>; for one that is always public, ${where}.<function>.`);
    }
    return isAdmin ? admin : publicOnly(where, admin, pub);
}
