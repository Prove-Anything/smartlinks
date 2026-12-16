// src/api/serviceAccounts.ts
//
// A collection's service accounts: identities for the systems that work with it (an ERP, a warehouse
// system, an agency's integration), each with its own key and access level. A service account is a member of
// its HOME collection, like a person on the team, and optionally of other collections too ("also works on"),
// each with its own access. It belongs to its home collection — not to whoever made it — so it keeps working
// when people leave. (A personal API key is different: it IS its person, with everything they can do.) Use its key as the bearer (`initializeApi({ bearerToken: key })` or an
// `Authorization: Bearer <key>` header); it can do what a person with the same access can on that collection
// it works on only. It can't invite people, change anyone's access, make keys or other service accounts, make
// collections or hand a collection over.
//
// Only the home collection renames it, gives it a new key, deletes it (everywhere) or adds it to another
// collection — and adding needs you to be an admin of that collection too. A collection it also works on can
// change its access there or remove it from there.
//
// Managed by the collection's admins (Studio → Team → Service accounts). The key is shown ONCE, when the
// account is made or given a new key; only its hash is kept.
//
// Endpoints: /admin/collection/:collectionId/service-accounts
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
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
function enc(v) { return encodeURIComponent(v); }
/** Accounts for programs, not people: create one, give it a key, and say which collections it may reach. */
export var serviceAccounts;
(function (serviceAccounts) {
    const base = (collectionId) => `/admin/collection/${enc(collectionId)}/service-accounts`;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The service accounts that work on this collection — its own (`home: true`, with `alsoOn`) and other
         * collections' (`home: false`, with `homeCollection`) — never their keys, and the access levels that can be
         * given (`access`). A page at a time (`limit` and `cursor`; 50 unless you say otherwise).
         * GET /service-accounts
         *
         * @example
         * ```typescript
         * let page = await serviceAccounts.admin.list({ collectionId: 'coll_123' })
         * page.items  // ServiceAccount[]
         * page.access // ["User", "Reporter", "Assigner", "Admin"]
         * while (page.nextCursor) page = await serviceAccounts.admin.list({ collectionId: 'coll_123', cursor: page.nextCursor })
         * ```
         */
        async function list(params) {
            checkArgs("serviceAccounts.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            return request(`${base(collectionId)}${listQuery(options)}`);
        }
        admin.list = list;
        /**
         * Make a service account → `{ serviceAccount, key }`. Show the key once — it can't be read again. You can't
         * give it more access than you have. POST /service-accounts
         */
        async function create(params) {
            checkArgs("serviceAccounts.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            return post(base(collectionId), input);
        }
        admin.create = create;
        /** Rename it (home collection only) and/or change its access on this collection. PUT /service-accounts/:id */
        async function update(id, params) {
            checkArgs("serviceAccounts.admin.update(id, { collectionId, … })", arguments, true);
            const { collectionId } = params, input = __rest(params, ["collectionId"]);
            const out = await put(`${base(collectionId)}/${enc(id)}`, input);
            return out.serviceAccount;
        }
        admin.update = update;
        /** Give it a new key → `{ key }` (shown once; home collection only); the old key stops working within a minute. POST /service-accounts/:id/key */
        async function newKey(id, params) {
            checkArgs("serviceAccounts.admin.newKey(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            return post(`${base(collectionId)}/${enc(id)}/key`, {});
        }
        admin.newKey = newKey;
        /**
         * Let it work on another collection too, or change its access there. Call on its home collection; you must
         * be an admin of `input.collectionId` as well, and can't give more access than you have there.
         * POST /service-accounts/:id/collections
         */
        async function addTo(id, params) {
            checkArgs("serviceAccounts.admin.addTo(id, { collectionId, otherCollectionId, access })", arguments, true);
            const { collectionId, otherCollectionId, access } = params;
            const out = await post(`${base(collectionId)}/${enc(id)}/collections`, { collectionId: otherCollectionId, access });
            return out.serviceAccount;
        }
        admin.addTo = addTo;
        /** Stop it working on `otherCollectionId` (call on its home collection). DELETE /service-accounts/:id/collections/:otherId */
        async function removeFrom(id, params) {
            checkArgs("serviceAccounts.admin.removeFrom(id, { collectionId, otherCollectionId })", arguments, true);
            const { collectionId, otherCollectionId } = params;
            return del(`${base(collectionId)}/${enc(id)}/collections/${enc(otherCollectionId)}`);
        }
        admin.removeFrom = removeFrom;
        /**
         * On its home collection: delete it — its key stops working and its access is removed everywhere. On another
         * collection it works on: remove it from that collection only. DELETE /service-accounts/:id
         */
        async function remove(id, params) {
            checkArgs("serviceAccounts.admin.remove(id, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${base(collectionId)}/${enc(id)}`);
        }
        admin.remove = remove;
    })(admin = serviceAccounts.admin || (serviceAccounts.admin = {}));
})(serviceAccounts || (serviceAccounts = {}));
