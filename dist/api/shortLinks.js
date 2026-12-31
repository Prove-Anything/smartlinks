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
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
const enc = encodeURIComponent;
function query(params) {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params))
        if (v !== undefined && v !== null && v !== '')
            q.set(k, String(v));
    const s = q.toString();
    return s ? `?${s}` : '';
}
/**
 * Short links (admin): a business's own short addresses, like bit.ly, on prv.bz, gtin.app or its own domain,
 * to any web address or to anything in SmartLinks (its front page, a product, an item, a page). The destination
 * can change after the code is printed; the code and domain never do. Opens are counted by day, with country,
 * city, device and channel (QR, NFC or link). See docs/short-links.md.
 *
 * @example
 * ```typescript
 * const link = await shortLinks.admin.create({ collectionId, target: { kind: 'product', productId }, name: 'Bottle neck tag' })
 * link.shortUrl            // https://prv.bz/Ab3x9Kq
 * `${link.shortUrl}?q`     // what to put in a QR code, so its opens count as QR
 * ```
 */
export var shortLinks;
(function (shortLinks) {
    const adm = (c) => `/admin/collection/${enc(c)}/shortLinks`;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The business's links, newest first (or most opened, `orderBy: [{ opens: 'desc' }]`), 50 at a time unless
         * you give a `limit` (at most 200). Pass `nextCursor` back as `cursor` for the next page.
         */
        async function list(params) {
            const { collectionId } = params, opts = __rest(params, ["collectionId"]);
            return request(`${adm(collectionId)}${listQuery(opts)}`);
        }
        admin.list = list;
        /** One link. */
        async function get(linkId, params) {
            return request(`${adm(params.collectionId)}/${enc(linkId)}`);
        }
        admin.get = get;
        /**
         * Make a link. A web address is checked with Google Web Risk first.
         * @throws `shortLinks.code_taken` (409), `shortLinks.code_invalid` (400), `shortLinks.unsafe_url` (422),
         *   `shortLinks.daily_cap` (429: 500 new links a business a day), `shortLinks.target_invalid` (400)
         */
        async function create(params) {
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(adm(collectionId), input);
        }
        admin.create = create;
        /**
         * Change where a link goes, its name, campaign, UTM fields or end date, or pause it (`status: 'paused'`).
         *
         * **Replaces:** `target` and `utm` are each replaced whole by the one you send.
         * @throws `shortLinks.blocked` (403) for a link SmartLinks switched off
         */
        async function update(linkId, params) {
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/${enc(linkId)}`, input);
        }
        admin.update = update;
        /** Delete a link: it stops working, its opens stay in the totals, and its code is never given out again. */
        async function remove(linkId, params) {
            return del(`${adm(params.collectionId)}/${enc(linkId)}`);
        }
        admin.remove = remove;
        /** Is a code of your own free on a domain? Codes are compared without case ("Summer" takes "summer"). */
        async function checkCode(params) {
            const { collectionId } = params, q = __rest(params, ["collectionId"]);
            return request(`${adm(collectionId)}/check${query(q)}`);
        }
        admin.checkCode = checkCode;
        /**
         * Opens of one link: by day (with QR / NFC counts and unique visitors), or broken down by country, region,
         * city, device, os, browser, channel, referrer or language. Only people: link previews and bots are left out.
         */
        async function opens(linkId, params) {
            const { collectionId } = params, q = __rest(params, ["collectionId"]);
            return request(`${adm(collectionId)}/${enc(linkId)}/opens${query(q)}`);
        }
        admin.opens = opens;
        /** Opens of all the business's links together, the same way as `opens`. */
        async function opensAll(params) {
            const { collectionId } = params, q = __rest(params, ["collectionId"]);
            return request(`${adm(collectionId)}/opens${query(q)}`);
        }
        admin.opensAll = opensAll;
        /**
         * The short domains the business can make links on, in `items`. A small fixed set: it always comes back
         * whole, so there is no `limit` or `cursor` and `nextCursor` is always `null`.
         */
        async function domains(params) {
            return request(`${adm(params.collectionId)}/domains`);
        }
        admin.domains = domains;
    })(admin = shortLinks.admin || (shortLinks.admin = {}));
})(shortLinks || (shortLinks = {}));
