// src/api/secrets.ts
//
// Sealed-secret store — the credentials that back integration flows and other
// server-side handlers. WRITE-ONLY from the client: you can set, rotate, list
// (refs + masked hints + metadata) and delete, but a value NEVER comes back over the
// API. It is sealed at rest and resolved server-side only, at execution time.
//
// Two kinds:
//   - an APP's own secret (`put` / `listOwn` / `removeOwn`): saved by name from the app's admin
//     screen, read by that app's server functions with ctx.secrets.get('<name>'). Another app's
//     secret of the same name is a different secret.
//   - a collection secret (`set` / `rotate` / ...): `set` returns a generated `ref` to put on an
//     integration flow's config.connection.auth.credentialRef.
//
// Endpoints: /admin/collection/:collectionId/app/:appId/secrets, /admin/collection/:collectionId/secrets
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
import { request, post, put as put_, del, getAppContext } from "../http.js";
function enc(v) { return encodeURIComponent(v); }
function encodeQuery(params = {}) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === "")
            continue;
        search.set(key, String(value));
    }
    const qs = search.toString();
    return qs ? `?${qs}` : "";
}
/**
 * Sealed secrets: credentials kept on the server for integration flows and server functions. Write-only from a
 * browser: set, rotate and list them, never read a value back.
 */
export var secrets;
(function (secrets) {
    const base = (collectionId) => `/admin/collection/${enc(collectionId)}/secrets`;
    const appBase = (collectionId, opts) => {
        var _a;
        const app = (_a = opts.appId) !== null && _a !== void 0 ? _a : getAppContext();
        if (!app)
            throw new Error("secrets: no app — pass { appId } or initializeApi({ appId })");
        return `/admin/collection/${enc(collectionId)}/app/${enc(app)}/secrets`;
    };
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * Save this app's secret `name` on the collection (create or replace) — what the app's server
         * functions read with `ctx.secrets.get(name)` (declare `secrets:<name>` in the manifest). Call it
         * from your admin screen as a collection admin. Write-only: returns `{ ref: name, hint }`, never
         * the value. PUT /app/:appId/secrets/:name
         */
        async function setValue(name, params) {
            checkArgs("secrets.admin.setValue(name, { collectionId, value, … })", arguments, true);
            const { collectionId, value } = params, opts = __rest(params, ["collectionId", "value"]);
            return put_(`${appBase(collectionId, opts)}/${enc(name)}`, { value });
        }
        admin.setValue = setValue;
        /**
         * This app's secrets on the collection: names + masked hints (never values). Returns
         * `{ items, nextCursor }`: the secrets are in `items`, each `ref` being the name you saved it under. The
         * list is not paged, so `nextCursor` is always `null`. GET /app/:appId/secrets
         *
         * @example
         * ```typescript
         * const { items } = await secrets.admin.listOwn({ collectionId: 'coll_123' })
         * // items: [{ ref: 'shop-api-key', hint: '••••1234', ... }]
         * ```
         */
        async function listOwn(params) {
            checkArgs("secrets.admin.listOwn({ collectionId, … })", arguments, false);
            const { collectionId } = params, opts = __rest(params, ["collectionId"]);
            return request(appBase(collectionId, opts));
        }
        admin.listOwn = listOwn;
        /** Delete this app's secret `name`. DELETE /app/:appId/secrets/:name */
        async function removeOwn(name, params) {
            checkArgs("secrets.admin.removeOwn(name, { collectionId, … })", arguments, true);
            const { collectionId } = params, opts = __rest(params, ["collectionId"]);
            return del(`${appBase(collectionId, opts)}/${enc(name)}`);
        }
        admin.removeOwn = removeOwn;
        /**
         * List secrets as refs + masked hints + metadata (never values). Returns `{ items, nextCursor }`: the
         * secrets are in `items`, newest first. The list is not paged, so `nextCursor` is always `null`.
         * `purpose` narrows it to one purpose. GET /secrets
         *
         * @example
         * ```typescript
         * const { items } = await secrets.admin.list({ collectionId: 'coll_123', purpose: 'integration' })
         * ```
         */
        async function list(params) {
            checkArgs("secrets.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, query = __rest(params, ["collectionId"]);
            return request(`${base(collectionId)}${encodeQuery(query)}`);
        }
        admin.list = list;
        /**
         * Create a collection secret with a GENERATED ref. POST /secrets → { ref, hint }. Store the ref on a
         * flow. For a secret your app's server functions read by name, use `put` instead.
         */
        async function create(params) {
            checkArgs("secrets.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(base(collectionId), input);
        }
        admin.create = create;
        /** Metadata for one secret (never the value). GET /secrets/:ref */
        async function get(ref, params) {
            checkArgs("secrets.admin.get(ref, { collectionId })", arguments, true);
            const { collectionId } = params;
            return request(`${base(collectionId)}/${enc(ref)}`);
        }
        admin.get = get;
        /** Rotate/update a secret's value (and optionally name/purpose). PUT /secrets/:ref → { ref, hint } */
        async function rotate(ref, params) {
            checkArgs("secrets.admin.rotate(ref, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return put_(`${base(collectionId)}/${enc(ref)}`, input);
        }
        admin.rotate = rotate;
        /** Soft-delete a secret. DELETE /secrets/:ref */
        async function remove(ref, params) {
            checkArgs("secrets.admin.remove(ref, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${base(collectionId)}/${enc(ref)}`);
        }
        admin.remove = remove;
    })(admin = secrets.admin || (secrets.admin = {}));
})(secrets || (secrets = {}));
