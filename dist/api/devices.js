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
/**
 * Shared devices paired to the business (a tablet on the floor, a till), where people step in with
 * their badges (`badges.stepIn`). An admin adds one and gets a six-digit code; the device enters it with
 * `pair` and gets its own session. Unpairing ends that session. Only for a site with its own logins.
 * See docs/badges.md.
 */
export var devices;
(function (devices) {
    const adm = (c) => `/admin/collection/${enc(c)}/devices`;
    /**
     * On the device: enter the code an admin was given. Answers the device's own session; use it as the
     * bearer token on that device (`setBearerToken(paired.token)`).
     * @throws `BAD_CODE` when the code is wrong, used or out of time; `TOO_MANY_TRIES`
     */
    async function pair(params) {
        return post(`/public/collection/${enc(params.collectionId)}/devices/pair`, { code: params.code });
    }
    devices.pair = pair;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /** The business's devices (admin), a page at a time. */
        async function list(params) {
            const q = new URLSearchParams();
            if (params.includeUnpaired)
                q.set('includeUnpaired', 'true');
            if (params.limit)
                q.set('limit', String(params.limit));
            if (params.cursor)
                q.set('cursor', params.cursor);
            const s = q.toString();
            return request(`${adm(params.collectionId)}${s ? `?${s}` : ''}`);
        }
        admin.list = list;
        /** One device (admin). */
        async function get(deviceId, params) {
            return request(`${adm(params.collectionId)}/${enc(deviceId)}`);
        }
        admin.get = get;
        /**
         * Add a device (admin). Answers its pairing code: six digits, ten minutes, works once.
         * @example
         * ```typescript
         * const { device, code } = await devices.admin.create({ collectionId, name: 'Kitchen tablet', userGroups: ['floor-devices'] })
         * ```
         */
        async function create(params) {
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(adm(collectionId), input);
        }
        admin.create = create;
        /** A new pairing code for a device (admin): a replaced tablet. Its old session ends. */
        async function renewCode(deviceId, params) {
            return post(`${adm(params.collectionId)}/${enc(deviceId)}/pairing-code`, {});
        }
        admin.renewCode = renewCode;
        /** Unpair a device (admin): its session is refused from its next request. */
        async function unpair(deviceId, params) {
            return post(`${adm(params.collectionId)}/${enc(deviceId)}/unpair`, {});
        }
        admin.unpair = unpair;
    })(admin = devices.admin || (devices.admin = {}));
})(devices || (devices = {}));
