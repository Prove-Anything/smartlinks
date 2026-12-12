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
import { request, post } from "../http.js";
const enc = encodeURIComponent;
function qs(params) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
        if (v !== undefined && v !== null && v !== '')
            qs.set(k, String(v));
    const s = qs.toString();
    return s ? `?${s}` : '';
}
/**
 * Badges: a person's key for stepping in on a shared device. Badges are their own tool, not tags.
 *
 * - **Stepping in** (on a paired device): the device reads a badge and gets a step-in. The person then
 *   acts as themselves for one action or a few minutes, never with more than the device may do. A
 *   step-in is never a sign-in: send its token with a function call (`functions.call(…, { stepIn })`),
 *   and only functions that declare `signIn: 'named' | 'tap' | 'present'` accept it.
 * - **The business's own calls** (`list`, `issue`, `revoke`, `operatives.*`) need an admin sign-in.
 *
 * Only for a site with its own logins. See docs/badges.md.
 */
export var badges;
(function (badges) {
    const pub = (c) => `/public/collection/${enc(c)}/badges`;
    const adm = (c) => `/admin/collection/${enc(c)}/badges`;
    /**
     * Step in on this device with what it read. The device must be paired here, or signed in by someone
     * in one of the site's device user groups.
     *
     * @example
     * ```typescript
     * // A printed QR badge, where the site allows `named`:
     * const s = await badges.stepIn({ collectionId, level: 'named', code: scanned })
     * await functions.call(collectionId, 'clockIn', {}, { stepIn: s.token })
     * // A signed NFC tap (the d and c from the badge's URL):
     * const t = await badges.stepIn({ collectionId, level: 'tap', badgeId, d, c })
     * ```
     * @throws `STEP_IN_OFF`, `NOT_A_DEVICE`, `DEVICE_NOT_PAIRED`, `BADGE_NOT_ACCEPTED`, `PERSON_NOT_ACTIVE`, `TOO_MANY_TRIES`, `STEP_IN_UNAVAILABLE`
     */
    async function stepIn(params) {
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/stepIn`, input);
    }
    badges.stepIn = stepIn;
    /**
     * The first half of the strongest level, `present` (our native app talks to the chip): send the
     * chip's first answer, get the command to send back to it. Then `stepIn({ collectionId, level: 'present', challengeId, block })`
     * with the chip's second answer. Good for 60 seconds.
     */
    async function challenge(params) {
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(`${pub(collectionId)}/challenge`, input);
    }
    badges.challenge = challenge;
    /** Step out: end a step-in now. */
    async function stepOut(params) {
        return post(`${pub(params.collectionId)}/stepOut`, {}, { 'X-SL-Step-In': params.token });
    }
    badges.stepOut = stepOut;
    /** The business's badges (admin), a page at a time. `userId` for one person's. */
    async function list(params) {
        const { collectionId, userId, includeEnded, limit, cursor } = params;
        return request(`${adm(collectionId)}${qs({ userId, includeEnded: includeEnded || undefined, limit, cursor })}`);
    }
    badges.list = list;
    /** One badge (admin). */
    async function get(badgeId, params) {
        return request(`${adm(params.collectionId)}/${enc(badgeId)}`);
    }
    badges.get = get;
    /**
     * Give someone a badge (admin). A `qr` badge's code comes back this once, to print.
     * @throws `DUPLICATE` when the chip or code is already someone's active badge; `OWN_LOGINS_REQUIRED`
     */
    async function issue(params) {
        const { collectionId } = params, input = __rest(params, ["collectionId"]);
        return post(adm(collectionId), input);
    }
    badges.issue = issue;
    /** End a badge (admin): lost, returned or revoked. The person's step-ins end with it. */
    async function revoke(badgeId, params) {
        return post(`${adm(params.collectionId)}/${enc(badgeId)}/revoke`, { reason: params.reason || 'revoked' });
    }
    badges.revoke = revoke;
    /** People who only step in with a badge: no password, no sign-in anywhere (admin). */
    let operatives;
    (function (operatives) {
        /**
         * Add someone who only steps in (admin): a user with no way to sign in, their contact, their user groups.
         * @example
         * ```typescript
         * const jane = await badges.operatives.create({ collectionId, firstName: 'Jane', lastName: 'Smith', userGroups: ['pickers'] })
         * await badges.issue({ collectionId, userId: jane.userId, kind: 'qr' })
         * ```
         */
        async function create(params) {
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/operatives`, input);
        }
        operatives.create = create;
        /** Switch someone off (admin): their step-ins end and no badge of theirs works. */
        async function disable(userId, params) {
            return post(`${adm(params.collectionId)}/operatives/${enc(userId)}/disable`, {});
        }
        operatives.disable = disable;
        /** Switch someone back on (admin). */
        async function enable(userId, params) {
            return post(`${adm(params.collectionId)}/operatives/${enc(userId)}/enable`, {});
        }
        operatives.enable = enable;
    })(operatives = badges.operatives || (badges.operatives = {}));
})(badges || (badges = {}));
