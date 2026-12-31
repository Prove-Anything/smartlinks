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
// src/api/collection.ts
import { checkArgs } from "../args.js";
import { request, post, put, del } from "../http.js";
import { listQuery } from "../list.js";
import { pickAdmin } from "../adminIf.js";
/**
 * A collection is one business's space: its products, people and settings. Read one, list the ones you manage,
 * and manage its address and domains.
 */
export var collections;
(function (collections) {
    /**
     * Retrieves a single Collection by its ID.
     * @param collectionId – Identifier of the collection
     * @param admin – If true, fetches from the admin endpoint
     * @returns Promise resolving to a CollectionResponse object
     * @throws ErrorResponse if the request fails
     */
    async function get(collectionId) {
        return _get(false, collectionId);
    }
    collections.get = get;
    async function _get(admin, collectionId) {
        const base = admin ? '/admin/collection' : '/public/collection';
        const path = `${base}/${encodeURIComponent(collectionId)}`;
        return request(path);
    }
    /**
     * Retrieve a collection by its shortId (public endpoint).
     * @param shortId – The short identifier of the collection
     * @returns Promise resolving to a CollectionResponse object
     */
    async function getShortId(shortId) {
        const path = `/public/collection/getShortId/${encodeURIComponent(shortId)}`;
        return request(path);
    }
    collections.getShortId = getShortId;
    /**
     * Resolve the collection for the current Hub domain (public endpoint).
     *
     * The server derives the requesting domain from the request headers
     * (`X-Source-Domain` / `X-Forwarded-Host` / `Host`), so no identifier is
     * passed — this is the call a Hub frontend makes on load to find out which
     * collection it is serving, whether it's reached via `{brand}.smartlinks.host`
     * or a bring-your-own custom domain (e.g. `hub.acme.com`).
     *
     * @returns Promise resolving to the CollectionResponse mapped to the domain
     * @throws ErrorResponse (404) if no collection is mapped to the domain
     */
    async function getByHub() {
        const path = `/public/collection/getByHub`;
        return request(path);
    }
    collections.getByHub = getByHub;
    /**
     * Resolve the collection for an explicit Hub domain (public endpoint).
     *
     * Unlike {@link getByHub}, the domain is passed explicitly rather than derived
     * from request headers — use this for raw/cross-origin calls where the Hub
     * frontend knows its own hostname (e.g. "erbauer.smartlinks.host").
     *
     * @param domain – The Hub domain to resolve (custom domain or {brand}.smartlinks.host)
     * @returns Promise resolving to the CollectionResponse mapped to the domain
     * @throws ErrorResponse (404) if no collection is mapped to the domain
     */
    async function getByDomain(domain) {
        const path = `/public/collection/by-domain/${encodeURIComponent(domain)}`;
        return request(path);
    }
    collections.getByDomain = getByDomain;
    /**
     * Retrieve a specific settings group for a collection.
     * Public reads return the public view of the settings group. If the stored payload contains
     * a top-level `admin` object, that block is omitted from public responses and included when
     * `admin === true`.
     * @param collectionId – Identifier of the collection
     * @param settingGroup – The settings group name
     * @param admin – If true, use the admin endpoint and include the admin-only settings block
     * @returns Promise resolving to the settings object, with the group's name as `id`. Say what the group
     *   holds for typed fields: `collections.getSettings<MyGroup>(…)`. A group that does not exist answers
     *   `null` (the server answers nothing for it, and so does it for a group only the business may read),
     *   so allow for that where the group may be missing: `(await collections.getSettings(…)) ?? defaults`.
     */
    async function getSettings(collectionId, params) {
        checkArgs("collections.getSettings(collectionId, { settingGroup })", arguments, true);
        const { settingGroup } = params;
        return _getSettings(false, collectionId, settingGroup);
    }
    collections.getSettings = getSettings;
    async function _getSettings(admin, collectionId, settingGroup) {
        var _a;
        const base = admin ? '/admin/collection' : '/public/collection';
        const path = `${base}/${encodeURIComponent(collectionId)}/settings/${encodeURIComponent(settingGroup)}`;
        // A group that does not exist is answered with no body (a 204): nothing, not an error.
        return (_a = (await request(path))) !== null && _a !== void 0 ? _a : null;
    }
    /**
     * Retrieve all configured app module definitions for a collection (public endpoint),
     * plus the collection's `appConfig` entitlements data (`system.features`, `system.meters`,
     * `entitledAppGroups`, `itemRecordMode`, etc.) in the same response. See docs/appConfig.md.
     * Prefer `appConfiguration.getAppConfig()` / `isFeatureEnabled()` for entitlement reads —
     * they call this endpoint under the hood and cache the result.
     * @param collectionId – Identifier of the collection
     * @returns Promise resolving to an AppsConfigResult containing the app catalog and entitlements
     * @throws ErrorResponse if the request fails
     */
    async function getAppsConfig(collectionId) {
        const path = `/public/collection/${encodeURIComponent(collectionId)}/app/config`;
        return request(path);
    }
    collections.getAppsConfig = getAppsConfig;
    /**
     * Invite a user to a collection by email (admin only). Creates or links their account in the login /
     * auth-kit collection (`loginCollectionId`, default `'global'`) and emails them an invite (new account)
     * or an added-to-collection notice (existing account); returns their `uid`. This does NOT grant access
     * on its own — follow with {@link setUserAccess} to set their level (this mirrors the console flow).
     * POST /user/inviteUser
     * @param collectionId - The collection the user is being added to (the invite's target)
     * @param input - Invite details (email, optional name, access level, login collection, origin)
     * @returns Promise resolving to the invited user's `{ uid }`
     */
    async function inviteUser(collectionId, input) {
        var _a, _b;
        const consoleOrigin = (_a = input.consoleOrigin) !== null && _a !== void 0 ? _a : (typeof window !== 'undefined' ? window.location.origin : undefined);
        return post(`/user/inviteUser`, {
            email: input.email.trim(),
            name: input.name,
            collectionId: (_b = input.loginCollectionId) !== null && _b !== void 0 ? _b : 'global',
            targetCollectionId: collectionId,
            accessLevel: input.access,
            consoleOrigin
        });
    }
    collections.inviteUser = inviteUser;
    /**
     * The same calls through the admin route: the business's own view and actions (Studio, an app's
     * admin screens, server functions). Needs an admin sign-in. The plain functions above are the public ones.
     */
    let admin;
    (function (admin) {
        /** {@link collections.get} through the admin route. */
        async function get(collectionId) {
            return _get(true, collectionId);
        }
        admin.get = get;
        /** {@link collections.getSettings} through the admin route. `null` where the group does not exist. */
        async function getSettings(collectionId, params) {
            checkArgs("collections.admin.getSettings(collectionId, { settingGroup })", arguments, true);
            const { settingGroup } = params;
            return _getSettings(true, collectionId, settingGroup);
        }
        admin.getSettings = getSettings;
        /**
         * What the collection's installed apps need and whether it's there (sign-in, customers, products,
         * something to claim), in plain words, each with the screen that fixes it. Admin. Never fails on a
         * part it can't read: that part is left out.
         * @example const { ready, items } = await collections.admin.readiness(collectionId)
         */
        async function readiness(collectionId) {
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/readiness`);
        }
        admin.readiness = readiness;
        /**
         * The collections the signed-in user can work on (admin), a page at a time. Page with `limit`
         * (50 unless you say) and `cursor`. There is no public list of collections: read one with
         * `collections.get`.
         * @param options - `limit` and `cursor`
         * @returns Promise resolving to `{ items, nextCursor }`, where `items` are CollectionResponse objects
         * @throws ErrorResponse if the request fails
         *
         * @example
         * ```typescript
         * let page = await collections.admin.list({ limit: 50 })
         * page.items.forEach(c => console.log(c.id, c.title))
         * while (page.nextCursor) page = await collections.admin.list({ limit: 50, cursor: page.nextCursor })
         * ```
         */
        async function list(options = {}) {
            return request(`/admin/collection${listQuery(options)}`);
        }
        admin.list = list;
        /**
         * Check whether a Hub subdomain name is available to claim (admin only).
         * @param collectionId – Identifier of the collection making the request
         * @param name – Proposed subdomain prefix (lowercase letters, numbers, hyphens; max 63 chars)
         * @returns Promise resolving to { available, domain }
         * @throws ErrorResponse (400) if the name fails validation or is reserved
         */
        async function checkHubAvailability(collectionId, params) {
            checkArgs("collections.admin.checkHubAvailability(collectionId, { name })", arguments, true);
            const { name } = params;
            const queryParams = new URLSearchParams({ name });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/hub/available?${queryParams}`;
            return request(path);
        }
        admin.checkHubAvailability = checkHubAvailability;
        /**
         * Claim or rename the Hub subdomain for a collection (admin only).
         *
         * Maps `{hubName}.smartlinks.host` to the collection. If the collection
         * already had a different hub name, the previous subdomain is released
         * automatically.
         *
         * @param collectionId – Identifier of the collection
         * @param hubName – The subdomain prefix to claim (e.g. "acme")
         * @returns Promise resolving to the updated CollectionResponse (with hubName set)
         * @throws ErrorResponse (400) on invalid/reserved name, (409) if already taken by another collection
         */
        async function claimHub(collectionId, params) {
            checkArgs("collections.admin.claimHub(collectionId, { hubName })", arguments, true);
            const { hubName } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/hub`;
            return post(path, { hubName });
        }
        admin.claimHub = claimHub;
        /**
         * Connect one of the collection's own domains and start its certificate (admin only).
         *
         * @param collectionId – Identifier of the collection
         * @param domain – The fully-qualified domain (e.g. "id.acme.com", "hub.acme.com")
         * @param target – `"links"` (default) for a links domain (GS1 Digital Links, short links, portal),
         *   or `"site"` for the collection's Hub domain.
         * @returns Promise resolving when registration has been initiated: a site subdomain's status, and
         *   `other` when the domain's other half (www.x.com and x.com) was connected with it; `{}` for a links domain
         * @throws ErrorResponse if the request fails (409 DOMAIN_IN_USE when it's already the other kind)
         */
        async function registerDomain(collectionId, params) {
            checkArgs("collections.admin.registerDomain(collectionId, { domain, target })", arguments, true);
            const { domain, target = "links" } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/domain`;
            return post(path, { domain, target });
        }
        admin.registerDomain = registerDomain;
        /**
         * Get the certificate status of the collection's own domain (admin only).
         * @param collectionId – Identifier of the collection
         * @param target – Which domain to check: `"links"` (default, its `redirectUrl`)
         *   or `"site"` (its Hub domain, `hubCustomDomain`)
         * @returns Promise resolving to the certificate / custom hostname details. Read `managed.state`
         *   ("ACTIVE", "PROVISIONING" or "FAILED"): both kinds of answer carry it
         * @throws ErrorResponse (404) if the relevant domain is not set
         */
        async function getDomainStatus(collectionId, params = {}) {
            checkArgs("collections.admin.getDomainStatus(collectionId, { target })", arguments, true);
            const { target = "links" } = params;
            const queryParams = new URLSearchParams({ target });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/domain?${queryParams}`;
            return request(path);
        }
        admin.getDomainStatus = getDomainStatus;
        /**
         * Remove the collection's links domain (admin only). It stops working straight away: QR codes,
         * GS1 Digital Links and short links printed with it no longer open. Its certificate goes and
         * `redirectUrl` is cleared. (Site domains are removed from the site's settings.)
         * @param collectionId – Identifier of the collection
         * @param domain – The links domain to remove
         * @returns Promise resolving to `{ released }`
         * @throws ErrorResponse (409 SITE_DOMAIN) if the domain is a site's domain
         */
        async function releaseDomain(collectionId, params) {
            checkArgs("collections.admin.releaseDomain(collectionId, { domain })", arguments, true);
            const { domain } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/domain/${encodeURIComponent(domain)}`;
            return del(path);
        }
        admin.releaseDomain = releaseDomain;
        /**
         * Update a specific settings group for a collection (admin endpoint).
         * This writes through the admin endpoint, but root-level fields are still part of the public
         * settings payload. Put confidential values under `settings.admin` if they should only be
         * returned on admin reads.
         * @param collectionId – Identifier of the collection
         * @param settingGroup – The settings group name
         * @param settings – The settings to save: an object, merged into what is stored (objects merge, lists
         *   and plain values replace)
         * @returns Promise resolving to the whole group after the merge
         *
         * **Merges:** the settings you send are merged into the stored group at every depth, so send only what changes. A list is replaced whole, and so is each group inside `publicAccess` (a group you leave out of `publicAccess` goes back to its default).
         */
        async function updateSettings(collectionId, params) {
            checkArgs("collections.admin.updateSettings(collectionId, { settingGroup, settings })", arguments, true);
            const { settingGroup, settings } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/settings/${encodeURIComponent(settingGroup)}`;
            return post(path, settings);
        }
        admin.updateSettings = updateSettings;
        /**
         * Create a new collection (admin only).
         * @param data – Collection creation data
         * @returns Promise resolving to a CollectionResponse object
         * @throws ErrorResponse if the request fails
         */
        async function create(data) {
            const path = `/admin/collection`;
            return post(path, data);
        }
        admin.create = create;
        /**
         * Update a collection (admin only).
         * @param collectionId – Identifier of the collection
         * @param data – Collection update data
         * @returns Promise resolving to a CollectionResponse object
         * @throws ErrorResponse if the request fails
         */
        async function update(collectionId, data) {
            const path = `/admin/collection/${encodeURIComponent(collectionId)}`;
            return put(path, data);
        }
        admin.update = update;
        /**
         * Delete a collection (admin only).
         * @param collectionId – Identifier of the collection
         * @returns Promise resolving to `{ id, deleted: true }`
         * @throws ErrorResponse if the request fails
         */
        async function remove(collectionId) {
            const path = `/admin/collection/${encodeURIComponent(collectionId)}`;
            return del(path);
        }
        admin.remove = remove;
        /**
         * Hand out new serial codes for a collection (admin only). Every call gives codes never given
         * before, carrying on from the collection's own counter: it is not a list to read twice.
         * @param collectionId - Identifier of the collection
         * @param startIndex - Not used: the codes always carry on from the collection's own counter
         * @param count - Number of serial codes to hand out (default: 10)
         * @returns Promise resolving to the new codes, in order
         * @throws ErrorResponse if the request fails
         */
        async function listSerials(params) {
            checkArgs("collections.admin.listSerials({ collectionId, startIndex, count })", arguments, false);
            const { collectionId, startIndex = 0, count = 10 } = params;
            const queryParams = new URLSearchParams({
                startIndex: startIndex.toString(),
                count: count.toString()
            });
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/getSN?${queryParams}`;
            return request(path);
        }
        admin.listSerials = listSerials;
        /**
         * Look up a serial number by code for a collection (admin only).
         * @param collectionId - Identifier of the collection
         * @param codeId - The serial number code to look up
         * @returns Promise resolving to the code's place in the series (1 = the first code handed out), or
         *   null when it is not one of this collection's codes
         * @throws ErrorResponse if the request fails
         */
        async function getBySerial(codeId, params) {
            checkArgs("collections.admin.getBySerial(codeId, { collectionId })", arguments, true);
            const { collectionId } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/lookupSN/${encodeURIComponent(codeId)}`;
            return request(path);
        }
        admin.getBySerial = getBySerial;
        /**
         * Assign a value to a serial number for a collection (admin only).
         * @param collectionId - Identifier of the collection
         * @param codeId - The serial number code to assign
         * @param value - What the code points at: a product id, or `{ productId, proofId? }` for one item
         * @returns Promise resolving to true when saved, or null when it is not one of this collection's codes
         * @throws ErrorResponse if the request fails
         */
        async function assignSN(codeId, params) {
            checkArgs("collections.admin.assignSN(codeId, { collectionId, value })", arguments, true);
            const { collectionId, value } = params;
            const path = `/admin/collection/${encodeURIComponent(collectionId)}/assignSN/${encodeURIComponent(codeId)}`;
            return post(path, { value });
        }
        admin.assignSN = assignSN;
        /**
         * List the users with access to a collection, each with their access level (admin only). Access is
         * stored in the collection's `roles` map (userId → level); this resolves each to name/email.
         * A page at a time: page with `limit` (50 unless you say) and `cursor`.
         * GET /admin/collection/:collectionId/getUsers
         * @param collectionId - Identifier of the collection
         * @param options - `limit` and `cursor`
         * @returns Promise resolving to `{ items, nextCursor }`, where `items` are the collection's users
         *
         * @example
         * ```typescript
         * let page = await collections.admin.listUsers({ collectionId: 'coll_123', limit: 50 })
         * page.items.forEach(u => console.log(u.email, u.access))
         * while (page.nextCursor) page = await collections.admin.listUsers({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
         * ```
         */
        async function listUsers(params) {
            checkArgs("collections.admin.listUsers({ collectionId, … })", arguments, false);
            const { collectionId } = params, options = __rest(params, ["collectionId"]);
            return request(`/admin/collection/${encodeURIComponent(collectionId)}/getUsers${listQuery(options)}`);
        }
        admin.listUsers = listUsers;
        /**
         * Grant, change, or remove a user's access level on a collection (admin only). Pass `null` or
         * `'None'` to remove access. The server enforces privilege-escalation rules — you cannot grant an
         * access level above your own, nor change a user whose level is above yours.
         * POST /admin/collection/:collectionId/updateUserAccess
         * @param collectionId - Identifier of the collection
         * @param userId - The user (auth uid) whose access to change
         * @param access - The new access level, or `null` to remove access
         */
        async function setUserAccess(userId, params) {
            checkArgs("collections.admin.setUserAccess(userId, { collectionId, access })", arguments, true);
            const { collectionId, access } = params;
            await post(`/admin/collection/${encodeURIComponent(collectionId)}/updateUserAccess`, {
                userId,
                access: access !== null && access !== void 0 ? access : 'None'
            });
        }
        admin.setUserAccess = setUserAccess;
    })(admin = collections.admin || (collections.admin = {}));
    function adminIf(isAdmin) {
        return pickAdmin('collections', isAdmin, admin, collections);
    }
    collections.adminIf = adminIf;
})(collections || (collections = {}));
