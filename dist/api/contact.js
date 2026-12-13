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
import { request, post, del, patch } from "../http.js";
import { listQuery } from "../list.js";
export var contacts;
(function (contacts) {
    /**
     * The standard query on contacts (admin only): filter, sort, page, count and total in one call.
     * POST /admin/collection/:collectionId/contacts/query
     *
     * Fields: contactId, userId, firstName, lastName, displayName, company, email, phone, tags, source,
     * locale, createdAt, updatedAt. Email and phone are the contact's main one. Deleted and erased
     * contacts are never returned.
     *
     * ```typescript
     * await contacts.query({
     *   collectionId,
     *   where: { tags: { hasAny: ['vip', 'trade'] }, createdAt: { gte: '2026-01-01' } },
     *   select: ['contactId', 'firstName', 'email'], count: true,
     * })
     * await contacts.query({ collectionId, groupBy: ['company'], aggregates: { people: { count: true } } })
     * ```
     */
    async function query(params) {
        checkArgs("contacts.query({ collectionId, … })", arguments, false);
        const { collectionId } = params, body = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/query`;
        return post(path, body);
    }
    contacts.query = query;
    /**
     * What a contacts query can use: its fields and what each can filter, sort, group or total.
     * GET /admin/collection/:collectionId/contacts/query
     */
    async function queryFields(params) {
        checkArgs("contacts.queryFields({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/query`;
        return request(path);
    }
    contacts.queryFields = queryFields;
    async function create(params) {
        checkArgs("contacts.create({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts`;
        return post(path, data);
    }
    contacts.create = create;
    /**
     * The collection's contacts, a page at a time (admin only). Pass `includeDeleted: true` to include
     * deleted contacts. For filters, sorting and totals use `contacts.query` or `contacts.search`.
     * GET /admin/collection/:collectionId/contacts
     *
     * @example
     * ```typescript
     * let page = await contacts.list({ collectionId: 'coll_123', limit: 50 })
     * page.items // Contact[]
     * while (page.nextCursor) page = await contacts.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * ```
     */
    async function list(named) {
        checkArgs("contacts.list({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts${listQuery(params)}`;
        return request(path);
    }
    contacts.list = list;
    /**
     * Search the collection's contacts (admin only), a page at a time: free text (`q`, with `typeahead`
     * for search-as-you-type), or filters on email, phone, id, tags, source and custom fields. Filter by
     * when the contact was created with a range: `createdAt: { gte, lte }`.
     * GET /admin/collection/:collectionId/contacts/search
     *
     * @example
     * ```typescript
     * let page = await contacts.search({ collectionId, q: 'joh', typeahead: true, limit: 20 })
     * page.items // Contact[]
     * if (page.nextCursor) page = await contacts.search({ collectionId, q: 'joh', typeahead: true, limit: 20, cursor: page.nextCursor })
     *
     * // Contacts created in November
     * await contacts.search({ collectionId, createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' } })
     * ```
     */
    async function search(_a) {
        var { collectionId, tags, tagsAll } = _a, rest = __rest(_a, ["collectionId", "tags", "tagsAll"]);
        // A comma list is sent the same way as an array: the parameter repeated.
        const many = (v) => v === undefined ? undefined : Array.isArray(v) ? v : v.split(",").map(t => t.trim());
        const qs = listQuery(Object.assign(Object.assign({}, rest), { tags: many(tags), tagsAll: many(tagsAll) }));
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/search${qs}`;
        return request(path);
    }
    contacts.search = search;
    async function get(contactId, named) {
        checkArgs("contacts.get(contactId, { collectionId, … })", arguments, true);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const query = new URLSearchParams();
        if ((params === null || params === void 0 ? void 0 : params.includeDeleted) !== undefined)
            query.set("includeDeleted", String(params.includeDeleted));
        const qs = query.toString();
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}${qs ? `?${qs}` : ""}`;
        return request(path);
    }
    contacts.get = get;
    async function update(contactId, params) {
        checkArgs("contacts.update(contactId, { collectionId, … })", arguments, true);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}`;
        return patch(path, data);
    }
    contacts.update = update;
    async function remove(contactId, params) {
        checkArgs("contacts.remove(contactId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}`;
        return del(path);
    }
    contacts.remove = remove;
    async function resolve(named) {
        checkArgs("contacts.resolve({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const query = new URLSearchParams();
        if (params.email)
            query.set("email", params.email);
        if (params.phone)
            query.set("phone", params.phone);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/lookup?${query.toString()}`;
        return request(path);
    }
    contacts.resolve = resolve;
    async function upsert(params) {
        checkArgs("contacts.upsert({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/upsert`;
        return post(path, data);
    }
    contacts.upsert = upsert;
    // Public contact upsert (privacy-safe): returns only ok + contactId
    async function publicUpsert(params) {
        checkArgs("contacts.publicUpsert({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/contact`;
        return post(path, data);
    }
    contacts.publicUpsert = publicUpsert;
    // Public: Get "my" contact (requires auth bearer token)
    async function publicGetMine(params) {
        checkArgs("contacts.publicGetMine({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/contact/me`;
        return request(path);
    }
    contacts.publicGetMine = publicGetMine;
    // Public: Update "my" contact (requires auth bearer token)
    async function publicUpdateMine(params) {
        checkArgs("contacts.publicUpdateMine({ collectionId, … })", arguments, false);
        const { collectionId } = params, data = __rest(params, ["collectionId"]);
        const path = `/public/collection/${encodeURIComponent(collectionId)}/contact/me`;
        return patch(path, data);
    }
    contacts.publicUpdateMine = publicUpdateMine;
    /**
     * Public: Get the contact schema for a collection.
     * GET /public/collection/:collectionId/contact/schema
     *
     * Returns a ContactSchemaResponse describing all publicly visible contact fields.
     * Core fields and collection-defined custom fields are merged into a single flat schema.
     *
     * Fields not in `publicVisibleFields` are stripped entirely from the response.
     * Fields visible but not in `publicEditableFields` have `ui:disabled: true` in `uiSchema`.
     *
     * Use `fieldOrder` to render fields in the correct sequence, and `evaluateConditions`
     * from the types package to handle conditional field visibility.
     *
     * @example
     * ```typescript
     * import { contacts, evaluateConditions } from '@proveanything/smartlinks'
     *
     * const schema = await contacts.publicGetSchema({ collectionId })
     *
     * for (const fieldId of schema.fieldOrder) {
     *   const property = schema.schema.properties[fieldId]
     *   const ui       = schema.uiSchema[fieldId] || {}
     *   const visible  = evaluateConditions(property.conditions, property.showWhen, formValues)
     *   const disabled = ui['ui:disabled'] === true
     *   if (visible) renderField({ fieldId, property, ui, disabled })
     * }
     * ```
     */
    async function publicGetSchema(params) {
        checkArgs("contacts.publicGetSchema({ collectionId })", arguments, false);
        const { collectionId } = params;
        const path = `/public/collection/${encodeURIComponent(collectionId)}/contact/schema`;
        return request(path);
    }
    contacts.publicGetSchema = publicGetSchema;
    async function erase(contactId, params) {
        checkArgs("contacts.erase(contactId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}/erase`;
        return post(path, {});
    }
    contacts.erase = erase;
    /**
     * Admin: pairs of contacts that look like one person.
     * GET /admin/collection/:collectionId/contacts/duplicates
     *
     * The pattern it finds: someone the collection knew by email first (an import, a list, a form) who
     * later signed in. Their sign-in got a second contact, which could not take the email the first one
     * already held — so one contact has the email and no sign-in, the other the sign-in (and everything
     * they did) and no email. The match is made on the server, on verified addresses only.
     *
     * Checks a window of contacts per call and returns the pairs found in it (`items`); `scanned` is how
     * many contacts it checked. While `nextCursor` is not null, call again with it as `cursor` to check
     * the next window.
     *
     * @example
     * ```typescript
     * const { items: pairs } = await contacts.listDuplicates({ collectionId })
     * for (const pair of pairs) {
     *   await contacts.merge(pair.keep.contactId, { collectionId, fromContactId: pair.merge.contactId })
     * }
     * ```
     */
    async function listDuplicates(named) {
        checkArgs("contacts.listDuplicates({ collectionId, … })", arguments, false);
        const { collectionId } = named, params = __rest(named, ["collectionId"]);
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/duplicates${listQuery(params)}`;
        return request(path);
    }
    contacts.listDuplicates = listDuplicates;
    /**
     * Admin: fold contact `fromContactId` INTO contact `keepContactId`.
     * POST /admin/collection/:collectionId/contacts/:keepContactId/merge
     *
     * The kept contact gains the other's sign-in, emails and phones, and anything it had no value for;
     * its own values win. Everything recorded against the other contact moves to the kept one. Consent is
     * never loosened: an opt-out on either contact stays an opt-out. The other contact is soft-deleted and
     * marked with `customFields.mergedInto`.
     *
     * Refused (HTTP 409, `error` = a `ContactMergeErrorCode`) when the two have different sign-ins
     * (`LOGIN_CONFLICT`) or are both members of the same loyalty scheme (`LOYALTY_CONFLICT`).
     */
    async function merge(keepContactId, params) {
        checkArgs("contacts.merge(keepContactId, { collectionId, fromContactId })", arguments, true);
        const { collectionId, fromContactId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(keepContactId)}/merge`;
        return post(path, { fromContactId });
    }
    contacts.merge = merge;
    /**
     * Admin: the contact that carries a sign-in, attaching the sign-in first to the contact that already
     * holds its verified email or phone.
     * POST /admin/collection/:collectionId/contacts/link-login
     *
     * For a service about to create a contact for a `userId`: call this first and only create when it
     * throws 404 (`NOTHING_TO_LINK`), so a person the collection already knows by email stays one contact.
     * The address is read from the sign-in itself and must be verified; nothing the caller says about an
     * email is used. Never creates a contact.
     *
     * @example
     * ```typescript
     * let contactId: string
     * try {
     *   contactId = (await contacts.linkLogin(userId, { collectionId })).contactId
     * } catch (err) {
     *   if (err.statusCode !== 404) throw err
     *   contactId = (await contacts.create({ collectionId, userId, source: 'my-service' })).contactId
     * }
     * ```
     */
    async function linkLogin(userId, params) {
        checkArgs("contacts.linkLogin(userId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/link-login`;
        return post(path, { userId });
    }
    contacts.linkLogin = linkLogin;
    // get user
    async function getUser(userId, params) {
        checkArgs("contacts.getUser(userId, { collectionId })", arguments, true);
        const { collectionId } = params;
        const path = `/admin/collection/${encodeURIComponent(collectionId)}/owner/${encodeURIComponent(userId)}`;
        return request(path);
    }
    contacts.getUser = getUser;
})(contacts || (contacts = {}));
