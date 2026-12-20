// src/api/companies.ts
// Companies: the customer that isn't one person. See docs/companies.md. Admin only: this is the business's
// own customer list. A company is thin on purpose (a name, its email domains, who looks after it, tags,
// your own fields); deals, stages and pipelines are an app's own records, which point at a company.
import { request, post, patch, del } from '../http.js';
const adm = (collectionId) => `/admin/collection/${encodeURIComponent(collectionId)}/companies`;
const one = (collectionId, companyId) => `${adm(collectionId)}/${encodeURIComponent(companyId)}`;
/** `?a=1&b=2` from the options given (undefined, null and '' are left out; arrays repeat the key). */
function qs(params) {
    if (!params)
        return '';
    const out = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null || value === '')
            continue;
        if (Array.isArray(value))
            value.forEach((v) => out.append(key, String(v)));
        else
            out.set(key, String(value));
    }
    const s = out.toString();
    return s ? `?${s}` : '';
}
/**
 * Companies: the customer that isn't one person (a business, a school, a club). The business's own list,
 * so every call needs an admin sign-in. See docs/companies.md.
 */
export var companies;
(function (companies) {
    /** The calls that need an admin sign-in (Studio, an app's admin screens). They fail for anyone else. */
    let admin;
    (function (admin) {
        /**
         * The standard query on companies: filter, sort, page, count and total in one call.
         * POST /admin/collection/:collectionId/companies/query
         *
         * Fields: id, name, domains, assignedTo, tags, people, createdAt, updatedAt, and your own under
         * `customFields.<name>` and `externalIds.<system>`. Deleted companies are never returned.
         *
         * ```typescript
         * await companies.admin.query(collectionId, { where: { tags: { hasAny: ['trade'] }, people: { gte: 5 } }, orderBy: [{ name: 'asc' }], count: true })
         * ```
         */
        async function query(collectionId, body) {
            return post(`${adm(collectionId)}/query`, body);
        }
        admin.query = query;
        /**
         * What a companies query can use: its fields and what each can filter, sort, group or total.
         * GET /admin/collection/:collectionId/companies/query
         */
        async function queryFields(collectionId) {
            return request(`${adm(collectionId)}/query`);
        }
        admin.queryFields = queryFields;
        /**
         * The collection's companies, newest first, a page at a time. Narrow it with `q` (part of the name or a
         * domain), `tag`, `assignedTo` or `domain` (the company that owns an email domain: none or one).
         * GET /admin/collection/:collectionId/companies
         *
         * @example
         * ```typescript
         * let page = await companies.admin.list(collectionId, { q: 'acme', limit: 50 })
         * while (page.nextCursor) page = await companies.admin.list(collectionId, { q: 'acme', limit: 50, cursor: page.nextCursor })
         *
         * // Whose address is this?
         * const [owner] = (await companies.admin.list(collectionId, { domain: 'jo@acme.com' })).items
         * ```
         */
        async function list(collectionId, params) {
            return request(`${adm(collectionId)}${qs(params)}`);
        }
        admin.list = list;
        /**
         * One company. Rejects with a 404 `NOT_FOUND` when there is none; pass `includeDeleted: true` to read
         * one that was deleted or merged (its `customFields.mergedInto` says where it went).
         * GET /admin/collection/:collectionId/companies/:companyId
         */
        async function get(collectionId, companyId, params) {
            return request(`${one(collectionId, companyId)}${(params === null || params === void 0 ? void 0 : params.includeDeleted) ? '?includeDeleted=true' : ''}`);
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
         * const acme = await companies.admin.create(collectionId, { name: 'Acme Ltd', domains: ['acme.com'], tags: ['trade'] })
         * acme.linked // 3: the contacts already known at acme.com
         * ```
         */
        async function create(collectionId, data) {
            return post(adm(collectionId), data);
        }
        admin.create = create;
        /**
         * Change the fields given, and only those. `domains` replaces the whole list; a domain that is new
         * links the contacts at it, and one taken away leaves the people who were already linked.
         * `customFields` are merged with the ones it has: pass a field as `null` to take it off.
         * PATCH /admin/collection/:collectionId/companies/:companyId
         */
        async function update(collectionId, companyId, data) {
            return patch(one(collectionId, companyId), data);
        }
        admin.update = update;
        /**
         * Delete a company. It gives up its domains and its people's links end; they stay as contacts. To join
         * two records of the same company, use `companies.admin.merge`.
         * DELETE /admin/collection/:collectionId/companies/:companyId
         */
        async function remove(collectionId, companyId) {
            return del(one(collectionId, companyId));
        }
        admin.remove = remove;
        /**
         * Fold company `fromCompanyId` INTO company `keepCompanyId`: the kept company's values win, domains,
         * tags and ids are joined, everyone at the other company moves across, and so do its orders, bookings
         * and records (`moved.facts`). The other company is deleted.
         * POST /admin/collection/:collectionId/companies/:keepCompanyId/merge
         *
         * Refused with a 409 `EXTERNAL_ID_CONFLICT` when the two carry different ids for the same outside
         * system (`details.key`). Also `SAME_COMPANY`, `KEEP_DELETED`, `NOT_FOUND`.
         */
        async function merge(collectionId, keepCompanyId, fromCompanyId) {
            return post(`${one(collectionId, keepCompanyId)}/merge`, { fromCompanyId });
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
             * unless you pass `includeEnded: true`. For a person's companies, see `contact.listCompanies`.
             * GET /admin/collection/:collectionId/companies/:companyId/contacts
             */
            async function list(collectionId, companyId, params) {
                return request(`${one(collectionId, companyId)}/contacts${qs(params)}`);
            }
            admin.list = list;
            /**
             * Put a contact at a company. Their first company becomes their primary one; pass `isPrimary: true`
             * to make this one primary instead. Adding someone who is already there changes that link.
             * POST /admin/collection/:collectionId/companies/:companyId/contacts
             *
             * @example
             * ```typescript
             * await companies.contacts.admin.add(collectionId, companyId, { contactId, role: 'Buyer' })
             * ```
             */
            async function add(collectionId, companyId, data) {
                return post(`${one(collectionId, companyId)}/contacts`, data);
            }
            admin.add = add;
            /**
             * Change a person's link to a company: their `role`, whether it is their primary company, or
             * `ended: true` when they have left (the link is kept, and another of their companies becomes primary).
             * PATCH /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             */
            async function update(collectionId, companyId, contactId, data) {
                return patch(`${one(collectionId, companyId)}/contacts/${encodeURIComponent(contactId)}`, data);
            }
            admin.update = update;
            /**
             * Take a link away altogether, because it was a mistake. For someone who has left, keep the history
             * with `update(…, { ended: true })`.
             * DELETE /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             */
            async function remove(collectionId, companyId, contactId) {
                return del(`${one(collectionId, companyId)}/contacts/${encodeURIComponent(contactId)}`);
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
            async function list(collectionId, params) {
                return request(`${adm(collectionId)}/suggestions${qs(params)}`);
            }
            admin.list = list;
            /**
             * Make the companies someone ticked, up to 100 at a time. Each item is a suggestion's `key`, with a
             * `name` to call the company something else or a `companyId` to put the group in one that exists.
             * Each stands alone: one that can't be done comes back with `error`, and the rest go ahead.
             * POST /admin/collection/:collectionId/companies/suggestions/accept
             */
            async function accept(collectionId, items) {
                return post(`${adm(collectionId)}/suggestions/accept`, { items });
            }
            admin.accept = accept;
        })(admin = suggestions.admin || (suggestions.admin = {}));
    })(suggestions = companies.suggestions || (companies.suggestions = {}));
})(companies || (companies = {}));
