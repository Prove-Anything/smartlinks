import type { Company, CompanyInput, CompanySaved, CompanyListOptions, CompanyPage, CompanyPageOptions, CompanyPerson, CompanyContact, CompanyContactInput, CompanyContactUpdate, CompanySuggestion, CompanySuggestionChoice, CompanySuggestionOutcome, CompanyMergeResult } from '../types/companies.js';
import type { StandardQuery, QueryResult, QueryDescription } from '../types/query.js';
/** What a company delete answers. */
export interface CompanyDeleted {
    id: string;
    deleted: true;
}
/**
 * Companies: the customer that isn't one person (a business, a school, a club). The business's own list,
 * so every call needs an admin sign-in. See docs/companies.md.
 */
export declare namespace companies {
    /** The calls that need an admin sign-in (Studio, an app's admin screens). They fail for anyone else. */
    namespace admin {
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
        function query(collectionId: string, body: StandardQuery): Promise<QueryResult>;
        /**
         * What a companies query can use: its fields and what each can filter, sort, group or total.
         * GET /admin/collection/:collectionId/companies/query
         */
        function queryFields(collectionId: string): Promise<QueryDescription>;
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
        function list(collectionId: string, params?: CompanyListOptions): Promise<CompanyPage<Company>>;
        /**
         * One company. Rejects with a 404 `NOT_FOUND` when there is none; pass `includeDeleted: true` to read
         * one that was deleted or merged (its `customFields.mergedInto` says where it went).
         * GET /admin/collection/:collectionId/companies/:companyId
         */
        function get(collectionId: string, companyId: string, params?: {
            includeDeleted?: boolean;
        }): Promise<Company>;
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
        function create(collectionId: string, data: CompanyInput): Promise<CompanySaved>;
        /**
         * Change the fields given, and only those. `domains` replaces the whole list; a domain that is new
         * links the contacts at it, and one taken away leaves the people who were already linked.
         * `customFields` are merged with the ones it has: pass a field as `null` to take it off.
         * PATCH /admin/collection/:collectionId/companies/:companyId
         */
        function update(collectionId: string, companyId: string, data: Partial<CompanyInput>): Promise<CompanySaved>;
        /**
         * Delete a company. It gives up its domains and its people's links end; they stay as contacts. To join
         * two records of the same company, use `companies.admin.merge`.
         * DELETE /admin/collection/:collectionId/companies/:companyId
         */
        function remove(collectionId: string, companyId: string): Promise<CompanyDeleted>;
        /**
         * Fold company `fromCompanyId` INTO company `keepCompanyId`: the kept company's values win, domains,
         * tags and ids are joined, everyone at the other company moves across, and so do its orders, bookings
         * and records (`moved.facts`). The other company is deleted.
         * POST /admin/collection/:collectionId/companies/:keepCompanyId/merge
         *
         * Refused with a 409 `EXTERNAL_ID_CONFLICT` when the two carry different ids for the same outside
         * system (`details.key`). Also `SAME_COMPANY`, `KEEP_DELETED`, `NOT_FOUND`.
         */
        function merge(collectionId: string, keepCompanyId: string, fromCompanyId: string): Promise<CompanyMergeResult>;
    }
    /** The people at a company. A person can be at several companies; one of them is their primary one. */
    namespace contacts {
        /** Who is at a company: needs an admin sign-in. */
        namespace admin {
            /**
             * The people at a company, newest link first, a page at a time. People who have left are left out
             * unless you pass `includeEnded: true`. For a person's companies, see `contact.listCompanies`.
             * GET /admin/collection/:collectionId/companies/:companyId/contacts
             */
            function list(collectionId: string, companyId: string, params?: CompanyPageOptions & {
                includeEnded?: boolean;
            }): Promise<CompanyPage<CompanyPerson>>;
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
            function add(collectionId: string, companyId: string, data: CompanyContactInput): Promise<CompanyContact>;
            /**
             * Change a person's link to a company: their `role`, whether it is their primary company, or
             * `ended: true` when they have left (the link is kept, and another of their companies becomes primary).
             * PATCH /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             */
            function update(collectionId: string, companyId: string, contactId: string, data: CompanyContactUpdate): Promise<CompanyContact>;
            /**
             * Take a link away altogether, because it was a mistake. For someone who has left, keep the history
             * with `update(…, { ended: true })`.
             * DELETE /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             */
            function remove(collectionId: string, companyId: string, contactId: string): Promise<CompanyDeleted>;
        }
    }
    /** "Make companies from your contacts": groups of contacts that look like one company. Nothing is made until you accept. */
    namespace suggestions {
        /** Suggested companies, and making them: needs an admin sign-in. */
        namespace admin {
            /**
             * Groups of contacts with no company that look like one, biggest first: by work email domain, then
             * by the company name they typed. A group needs `minPeople` contacts (2 unless you say).
             * GET /admin/collection/:collectionId/companies/suggestions
             */
            function list(collectionId: string, params?: CompanyPageOptions & {
                minPeople?: number;
            }): Promise<CompanyPage<CompanySuggestion>>;
            /**
             * Make the companies someone ticked, up to 100 at a time. Each item is a suggestion's `key`, with a
             * `name` to call the company something else or a `companyId` to put the group in one that exists.
             * Each stands alone: one that can't be done comes back with `error`, and the rest go ahead.
             * POST /admin/collection/:collectionId/companies/suggestions/accept
             */
            function accept(collectionId: string, items: CompanySuggestionChoice[]): Promise<{
                items: CompanySuggestionOutcome[];
            }>;
        }
    }
}
