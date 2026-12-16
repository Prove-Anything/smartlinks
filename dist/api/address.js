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
import { checkArgs } from "../args.js";
import { request, post } from "../http.js";
/**
 * The business's address in one place (admin): its name, what its front page shows, and its apps' pages
 * under `/_apps/<name>/` (prove docs/design/business-address.md, app-page-addresses.md). Changes reach
 * visitors within about a minute.
 */
export var address;
(function (address) {
    const base = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/address`;
    /**
     * Where an app's public page is, on the business's own address. Public: use it from the app's admin
     * ("Open the game") and from share buttons, instead of building the CDN address by hand. Add the app's
     * own route to it: `${link.url}#/play`. The page carries no collectionId or appId: the address says it.
     * Resolves null when the app has no page on that collection (not installed, or a connector).
     *
     * @example
     * const link = await SL.address.page(appId, { collectionId })
     * window.open(`${link?.url ?? fallback}#/play`, '_blank')
     */
    async function page(appId, params) {
        checkArgs("address.page(appId, { collectionId })", arguments, true);
        const { collectionId } = params;
        try {
            return await request(`/public/collection/${encodeURIComponent(collectionId)}/app/${encodeURIComponent(appId)}/page`);
        }
        catch (e) {
            if ((e === null || e === void 0 ? void 0 : e.statusCode) === 404)
                return null;
            throw e;
        }
    }
    address.page = page;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /** Everything about the business's address: name, own domain, front page, websites that can take it, app pages. */
        async function get(params) {
            checkArgs("address.admin.get({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(base(collectionId));
        }
        admin.get = get;
        /** Is this name free? (lower-case letters, numbers and hyphens) */
        async function checkName(params) {
            checkArgs("address.admin.checkName({ collectionId, name })", arguments, false);
            const { collectionId, name } = params;
            return request(`${base(collectionId)}/available?${new URLSearchParams({ name })}`);
        }
        admin.checkName = checkName;
        /**
         * Choose (or change) the business's name: `<name>.smartlinks.host`. The previous name is released.
         * @throws ErrorResponse 400 BAD_NAME, 409 NAME_TAKEN
         */
        async function setName(params) {
            checkArgs("address.admin.setName({ collectionId, name })", arguments, false);
            const { collectionId, name } = params;
            return post(`${base(collectionId)}/name`, { name });
        }
        admin.setName = setName;
        /**
         * What the front page shows. Applies to the business's name, its automatic address and its own domain
         * together. A website must be installed and live; a redirect must be https and not one of its own addresses.
         * @throws ErrorResponse 400 BAD_FRONT | BAD_URL | REDIRECT_LOOP, 404 APP_NOT_INSTALLED, 409 PRODUCTION_ONLY | NOT_A_WEBSITE
         */
        async function setFront(params) {
            checkArgs("address.admin.setFront({ collectionId, … })", arguments, false);
            const { collectionId } = params, front = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/front`, front);
        }
        admin.setFront = setFront;
        /**
         * Rename an app's page (old names keep redirecting) and/or show it on the holding page.
         * @throws ErrorResponse 400 PAGE_NAME_INVALID, 404 APP_NOT_INSTALLED, 409 PAGE_NAME_TAKEN
         */
        async function setPage(appId, params) {
            checkArgs("address.admin.setPage(appId, { collectionId, … })", arguments, true);
            const { collectionId } = params, change = __rest(params, ["collectionId"]);
            return post(`${base(collectionId)}/pages/${encodeURIComponent(appId)}`, change);
        }
        admin.setPage = setPage;
    })(admin = address.admin || (address.admin = {}));
})(address || (address = {}));
