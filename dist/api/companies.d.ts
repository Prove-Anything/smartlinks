import type { Company, CompanyInput, CompanySaved, CompanyListOptions, CompanyPerson, CompanyContact, CompanyContactInput, CompanyContactUpdate, CompanySuggestion, CompanySuggestionChoice, CompanySuggestionOutcome, CompanyMergeResult } from "../types/companies.js";
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * Companies: the customer that isn't one person (a business, a school, a club). The business's own list,
 * so every call needs an admin sign-in. See docs/companies.md.
 */
export declare namespace companies {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function query(params: {
            collectionId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What a companies query can use: its fields and what each can filter, sort, group or total.
         * GET /admin/collection/:collectionId/companies/query
         */
        function queryFields(params: {
            collectionId: string;
        }): Promise<QueryDescription>;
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
        function list(named: {
            collectionId: string;
        } & CompanyListOptions): Promise<ListResult<Company>>;
        /**
         * One company. Rejects with a 404 `NOT_FOUND` when there is none; pass `includeDeleted: true` to read
         * one that was deleted or merged (its `customFields.mergedInto` says where it went).
         * GET /admin/collection/:collectionId/companies/:companyId
         */
        function get(companyId: string, named: {
            collectionId: string;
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
         * const acme = await companies.admin.create({ collectionId, name: 'Acme Ltd', domains: ['acme.com'], tags: ['trade'] })
         * acme.linked // 3: the contacts already known at acme.com
         * ```
         */
        function create(params: {
            collectionId: string;
        } & CompanyInput): Promise<CompanySaved>;
        /**
         * Change the fields given, and only those. `domains` replaces the whole list; a domain that is new
         * links the contacts at it, and one taken away leaves the people who were already linked.
         * `customFields` are merged with the ones it has: pass a field as `null` to take it off.
         * PATCH /admin/collection/:collectionId/companies/:companyId
         *
         * **Merges:** `customFields` is merged into the stored one, key by key (one level), and a key sent as `null` is removed. `tags` and `externalIds` are replaced whole.
         */
        function update(companyId: string, params: {
            collectionId: string;
        } & Partial<CompanyInput>): Promise<CompanySaved>;
        /**
         * Delete a company. It gives up its domains and its people's links end; they stay as contacts, and
         * whichever other company each is at becomes their primary one. To join two records of the same
         * company, use `companies.admin.merge`.
         * DELETE /admin/collection/:collectionId/companies/:companyId
         */
        function remove(companyId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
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
        function merge(keepCompanyId: string, params: {
            collectionId: string;
            fromCompanyId: string;
        }): Promise<CompanyMergeResult>;
    }
    /** The people at a company. A person can be at several companies; one of them is their primary one. */
    namespace contacts {
        /** Who is at a company: needs an admin sign-in. */
        namespace admin {
            /**
             * The people at a company, newest link first, a page at a time. People who have left are left out
             * unless you pass `includeEnded: true`.
             * GET /admin/collection/:collectionId/companies/:companyId/contacts
             *
             * For a person's companies, see `contacts.admin.listCompanies`.
             */
            function list(named: {
                collectionId: string;
                companyId: string;
                includeEnded?: boolean;
            } & ListOptions): Promise<ListResult<CompanyPerson>>;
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
            function add(contactId: string, params: {
                collectionId: string;
                companyId: string;
            } & Omit<CompanyContactInput, 'contactId'>): Promise<CompanyContact>;
            /**
             * Change a person's link to a company: their `role`, whether it is their primary company, or
             * `ended: true` when they have left (the link is kept, and another of their companies becomes primary).
             * PATCH /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             *
             * Refused with `PRIMARY_REQUIRED` for `isPrimary: false`: make another of their companies primary
             * instead, and this one stops being it.
             */
            function update(contactId: string, params: {
                collectionId: string;
                companyId: string;
            } & CompanyContactUpdate): Promise<CompanyContact>;
            /**
             * Take a link away altogether, because it was a mistake. For someone who has left, keep the history:
             * `companies.contacts.admin.update(contactId, { collectionId, companyId, ended: true })`.
             * DELETE /admin/collection/:collectionId/companies/:companyId/contacts/:contactId
             */
            function remove(contactId: string, params: {
                collectionId: string;
                companyId: string;
            }): Promise<Deleted>;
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
            function list(named: {
                collectionId: string;
                minPeople?: number;
            } & ListOptions): Promise<ListResult<CompanySuggestion>>;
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
            function accept(params: {
                collectionId: string;
                items: CompanySuggestionChoice[];
            }): Promise<{
                items: CompanySuggestionOutcome[];
            }>;
        }
    }
}
