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
// src/api/companies.ts
// Companies: the customer that isn't one person. See docs/companies.md. Admin only: this is the business's
// own customer list. A company is thin on purpose (a name, its email domains, who looks after it, tags,
// your own fields); deals, stages and pipelines are an app's own records, which point at a company.
import { checkArgs } from "../args.js";
import { request, post, patch, del } from "../http.js";
import { listQuery } from "../list.js";
const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/companies`;
/**
 * Companies: the customer that isn't one person (a business, a school, a club). The business's own list,
 * so every call needs an admin sign-in. See docs/companies.md.
 */
export var companies;
(function (companies) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * The standard query on companies: filter, sort, page, count and total in one call.
         * POST /admin/collection/:collectionId/companies/query
         *
         * Fields: id, name, domains, assignedTo, tags, people, createdAt, updatedAt, and your own under
         * `customFields.<name>` and `externalIds.<system>`. Deleted companies are never returned.
         * `companies.admin.queryFields` gives the full list.
         *
         * ```typescript
         * await companies.admin.query({ collectionId, where: { tags: { hasAny: ['trade'] }, people: { gte: 5 } }, orderBy: [{ name: 'asc' }], count: true })
         * await companies.admin.query({ collectionId, groupBy: ['assignedTo'], aggregates: { companies: { count: true } } })
         * ```
         */
        async function query(params) {
            checkArgs("companies.admin.query({ collectionId, … })", arguments, false);
            const { collectionId } = params, body = __rest(params, ["collectionId"]);
            return post(`${adm(collectionId)}/query`, body);
        }
        admin.query = query;
        /**
         * What a companies query can use: its fields and what each can filter, sort, group or total.
         * GET /admin/collection/:collectionId/companies/query
         */
        async function queryFields(params) {
            checkArgs("companies.admin.queryFields({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${adm(collectionId)}/query`);
        }
        admin.queryFields = queryFields;
        /**
         * The collection's companies, newest first, a page at a time. Narrow it with `q` (part of the name or a domain),
         * `tag`, `assignedTo` or `domain` (the company that owns an email domain: none or one). For anything
         * more, use `companies.admin.query`.
         * GET /admin/collection/:collectionId/companies
         *
         * @example
         * ```typescript
         * let page = await companies.admin.list({ collectionId, q: 'acme', limit: 50 })
         * page.items // Company[]
         * while (page.nextCursor) page = await companies.admin.list({ collectionId, q: 'acme', limit: 50, cursor: page.nextCursor })
         *
         * // Whose address is this?
         * const [owner] = (await companies.admin.list({ collectionId, domain: 'jo@acme.com' })).items
         * ```
         */
        async function list(named) {
            checkArgs("companies.admin.list({ collectionId, … })", arguments, false);
            const { collectionId } = named, params = __rest(named, ["collectionId"]);
            return request(`${adm(collectionId)}${listQuery(params)}`);
        }
        admin.list = list;
        /**
         * One company. Rejects with a 404 `NOT_FOUND` when there is none; pass `includeDeleted: true` to read
         * one that was deleted or merged (its `customFields.mergedInto` says where it went).
         * GET /admin/collection/:collectionId/companies/:companyId
         */
        async function get(companyId, named) {
            checkArgs("companies.admin.get(companyId, { collectionId, … })", arguments, true);
            const { collectionId, includeDeleted } = named;
            return request(`${adm(collectionId)}/${encodeURIComponent(companyId)}${includeDeleted ? "?includeDeleted=true" : ""}`);
        }
        admin.get = get;
        /**
         * Make a company. Give it `domains` and the contacts with an address there, and no company yet, are
         * linked to it straight away: `linked` says how many.
         * POST /admin/collection/:collectionId/companies
         *
         * Refused with `NAME_REQUIRED`, `BAD_DOMAIN`, `FREE_MAIL_DOMAIN` (gmail.com can't belong to a company)
         * or, with a 409, `DOMAIN_TAKEN` (`details.companyId` is the company that has it).
         *
         * @example
         * ```typescript
         * const acme = await companies.admin.create({ collectionId, name: 'Acme Ltd', domains: ['acme.com'], tags: ['trade'] })
         * acme.linked // 3: the contacts already known at acme.com
         * ```
         */
        async function create(params) {
            checkArgs("companies.admin.create({ collectionId, … })", arguments, false);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return post(adm(collectionId), data);
        }
        admin.create = create;
        /**
         * Change the fields given, and only those. `domains` replaces the whole list; a domain that is new
         * links the contacts at it, and one taken away leaves the people who were already linked.
         * `customFields` are merged with the ones it has: pass a field as `null` to take it off.
         * PATCH /admin/collection/:collectionId/companies/:companyId
         *
         * **Merges:** `customFields` is merged into the stored one, key by key (one level), and a key sent as `null` is removed. `tags` and `externalIds` are replaced whole.
         */
        async function update(companyId, params) {
            checkArgs("companies.admin.update(companyId, { collectionId, … })", arguments, true);
            const { collectionId } = params, data = __rest(params, ["collectionId"]);
            return patch(`${adm(collectionId)}/${encodeURIComponent(companyId)}`, data);
        }
        admin.update = update;
        /**
         * Delete a company. It gives up its domains and its people's links end; they stay as contacts, and
         * whichever other company each is at becomes their primary one. To join two records of the same
         * company, use `companies.admin.merge`.
         * DELETE /admin/collection/:collectionId/companies/:companyId
         */
        async function remove(companyId, params) {
            checkArgs("companies.admin.remove(companyId, { collectionId })", arguments, true);
            const { collectionId } = params;
            return del(`${adm(collectionId)}/${encodeURIComponent(companyId)}`);
        }
        admin.remove = remove;
        /**
         * Fold company `fromCompanyId` INTO company `keepCompanyId`.
         * POST /admin/collection/:collectionId/companies/:keepCompanyId/merge
         *
         * The kept company's values win and its empty fields are filled; domains, tags and external ids are
         * joined; everyone at the other company moves across (someone at both keeps one link). The other
         * company is deleted and marked with `customFields.mergedInto`.
         *
         * Refused with a 409 `EXTERNAL_ID_CONFLICT` when the two carry different ids for the same outside
         * system (`details.key`): correct one first. Also `SAME_COMPANY`, `KEEP_DELETED`, `NOT_FOUND`.
         */
        async function merge(keepCompanyId, params) {
            checkArgs("companies.admin.merge(keepCompanyId, { collectionId, fromCompanyId })", arguments, true);
            const { collectionId, fromCompanyId } = params;
            return post(`${adm(collectionId)}/${encodeURIComponent(keepCompanyId)}/merge`, { fromCompanyId });
        }
        admin.merge = merge;
    })(admin = companies.admin || (companies.admin = {}));
    /** The people at a company. A person can be at several companies; one of them is their primary one. */
    let contacts;
    (function (contacts) {
        /** Who is at a company: needs an admin sign-in. */
        let admin;
        (function (admin) {
            /**
             * The people at a company, newest link first, a page at a time. People who have left are left out
             * unless you pass `includeEnded: true`.
             * GET /admin/collection/:collectionId/companies/:companyId/contacts
             *
             * For a person's companies, see `contacts.admin.listCompanies`.
             */
            async function list(named) {
                checkArgs("companies.contacts.admin.list({ collectionId, companyId, … })", arguments, false);
                const { collectionId, companyId } = named, params = __rest(named, ["collectionId", "companyId"]);
                return request(`${adm(collectionId)}/${encodeURIComponent(companyId)}/contacts${listQuery(params)}`);
            }
            admin.list = list;
            /**
             * Put a contact at a company. Their first company becomes their primary one; pass `isPrimary: true`
             * to make this one primary instead. Adding someone who is already there changes that link.
             * POST /admin/collection/:collectionId/companies/:companyId/contacts
             *
             * @example
             * ```typescript
             * await companies.contacts.admin.add(contactId, { collectionId, companyId, role: 'Buyer' })
             * ```
             */
            async function add(contactId, params) {
                checkArgs("companies.contacts.admin.add(contactId, { collectionId, companyId, … })", arguments, true);
                const { collectionId, companyId } = params, data = __rest(params, ["collectionId", "companyId"]);
                return post(`${adm(collectionId)}/${encodeURIComponent(companyId)}/contacts`, Object.assign({ contactId }, data));
            }
            admin.add = add;
            /**
             * Change a person's link to a company: their `role`, whether it is their primary company, or
             * `ended: true` when they have left (the link is kept, and another of their companies becomes primary).
             * PATCH /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             *
             * Refused with `PRIMARY_REQUIRED` for `isPrimary: false`: make another of their companies primary
             * instead, and this one stops being it.
             */
            async function update(contactId, params) {
                checkArgs("companies.contacts.admin.update(contactId, { collectionId, companyId, … })", arguments, true);
                const { collectionId, companyId } = params, data = __rest(params, ["collectionId", "companyId"]);
                return patch(`${adm(collectionId)}/${encodeURIComponent(companyId)}/contacts/${encodeURIComponent(contactId)}`, data);
            }
            admin.update = update;
            /**
             * Take a link away altogether, because it was a mistake. For someone who has left, keep the history:
             * `companies.contacts.admin.update(contactId, { collectionId, companyId, ended: true })`.
             * DELETE /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             */
            async function remove(contactId, params) {
                checkArgs("companies.contacts.admin.remove(contactId, { collectionId, companyId })", arguments, true);
                const { collectionId, companyId } = params;
                return del(`${adm(collectionId)}/${encodeURIComponent(companyId)}/contacts/${encodeURIComponent(contactId)}`);
            }
            admin.remove = remove;
        })(admin = contacts.admin || (contacts.admin = {}));
    })(contacts = companies.contacts || (companies.contacts = {}));
    /** "Make companies from your contacts": groups of contacts that look like one company. Nothing is made until you accept. */
    let suggestions;
    (function (suggestions) {
        /** Suggested companies, and making them: needs an admin sign-in. */
        let admin;
        (function (admin) {
            /**
             * Groups of contacts with no company that look like one, biggest first: by work email domain, then
             * by the company name they typed. A group needs `minPeople` contacts (2 unless you say).
             * GET /admin/collection/:collectionId/companies/suggestions
             */
            async function list(named) {
                checkArgs("companies.suggestions.admin.list({ collectionId, … })", arguments, false);
                const { collectionId } = named, params = __rest(named, ["collectionId"]);
                return request(`${adm(collectionId)}/suggestions${listQuery(params)}`);
            }
            admin.list = list;
            /**
             * Make the companies someone ticked, up to 100 at a time. Each item is a suggestion's `key`, with a
             * `name` to call the company something else or a `companyId` to put the group in one that exists.
             * Each stands alone: one that can't be done comes back with `error`, and the rest go ahead.
             * POST /admin/collection/:collectionId/companies/suggestions/accept
             *
             * @example
             * ```typescript
             * const { items } = await companies.suggestions.admin.list({ collectionId })
             * const done = await companies.suggestions.admin.accept({ collectionId, items: items.map((s) => ({ key: s.key })) })
             * done.items.filter((d) => d.error) // the ones that could not be made, each with why
             * ```
             */
            async function accept(params) {
                checkArgs("companies.suggestions.admin.accept({ collectionId, items })", arguments, false);
                const { collectionId, items } = params;
                return post(`${adm(collectionId)}/suggestions/accept`, { items });
            }
            admin.accept = accept;
        })(admin = suggestions.admin || (suggestions.admin = {}));
    })(suggestions = companies.suggestions || (companies.suggestions = {}));
})(companies || (companies = {}));
