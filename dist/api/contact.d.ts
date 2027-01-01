import type { ContactCompany } from "../types/companies.js";
import type { AdminCardActionResult, AdminCardItem } from "../types/adminCards.js";
import type { PersonPanel } from "../types/conversationExtensions.js";
import { Contact, ContactInput, ContactSearchOptions, PublicContactUpsertInput, PublicContactUpsertResult, UserSearchResult, ContactPatch, PublicGetMyContactResult, PublicUpdateMyContactResult, ContactSchemaResult, ContactDuplicatesResult, ContactMergeResult, ContactLinkLoginResult, ContactExportOptions, ContactExportResult, ContactBulkInput, ContactBulkResult } from "../types/index.js";
import type { StandardQuery, QueryResult, QueryDescription } from "../types/query.js";
import type { ListResult, ListOptions } from "../types/list.js";
import type { Deleted } from "../types/common.js";
/**
 * The people a business knows: its customers and leads. Find, create, change, merge and erase them (admin),
 * and let a person read and change their own (public).
 */
export declare namespace contacts {
    /** Create or find the visitor's own contact from what they typed (public). */
    function upsert(params: {
        collectionId: string;
    } & PublicContactUpsertInput): Promise<PublicContactUpsertResult>;
    /** The signed-in person's own contact (public). */
    function getMine(params: {
        collectionId: string;
    }): Promise<PublicGetMyContactResult>;
    /**
     * Change the signed-in person's own contact: only the fields given (public).
     *
     * **Merges:** `customFields` is merged into the stored one, key by key (one level).
     */
    function updateMine(params: {
        collectionId: string;
    } & ContactPatch): Promise<PublicUpdateMyContactResult>;
    /**
     * Public: Get the contact schema for a collection.
     * GET /public/collection/:collectionId/contact/schema
     *
     * Returns a ContactSchemaResult describing all publicly visible contact fields.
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
     * const schema = await contacts.getSchema({ collectionId })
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
    function getSchema(params: {
        collectionId: string;
    }): Promise<ContactSchemaResult>;
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * The standard query on contacts (admin only): filter, sort, page, count and total in one call.
         * POST /admin/collection/:collectionId/contacts/query
         *
         * Fields: id, userId, firstName, lastName, displayName, company, email, phone, tags, source,
         * locale, createdAt, updatedAt. Email and phone are the contact's main one. Deleted and erased
         * contacts are never returned. `company` is the name they typed; the company they are linked to is
         * `companyId` and `companyName`, which come when you name them in `select`, and `expand: ['company']`
         * brings the company itself.
         *
         * ```typescript
         * await contacts.admin.query({
         *   collectionId,
         *   where: { tags: { hasAny: ['vip', 'trade'] }, createdAt: { gte: '2026-01-01' } },
         *   select: ['id', 'firstName', 'email'], count: true,
         * })
         * await contacts.admin.query({ collectionId, groupBy: ['company'], aggregates: { people: { count: true } } })
         * ```
         */
        function query(params: {
            collectionId: string;
        } & StandardQuery): Promise<QueryResult>;
        /**
         * What a contacts query can use: its fields and what each can filter, sort, group or total.
         * GET /admin/collection/:collectionId/contacts/query
         */
        function queryFields(params: {
            collectionId: string;
        }): Promise<QueryDescription>;
        /**
         * Contacts as a spreadsheet (admin only). Say which contacts as a view (`where`, `q`), the ticked
         * ones (`ids`) or a segment (`segmentId`); nothing means everyone. The answer holds the file as text.
         * POST /admin/collection/:collectionId/contacts/export
         *
         * ```typescript
         * const file = await contacts.admin.exportCsv({
         *   collectionId,
         *   where: { lastActivityAt: { gte: '-12 months' } },
         *   columns: ['firstName', 'lastName', 'email', { field: 'customFields.level', header: 'Level' }],
         * })
         * saveAs(new Blob([file.csv], { type: 'text/csv;charset=utf-8' }), file.filename)
         * ```
         */
        function exportCsv(params: {
            collectionId: string;
        } & ContactExportOptions): Promise<ContactExportResult>;
        /**
         * One action on many contacts (admin only): today, `delete` (a soft delete). For a view or a segment
         * send `expected`, the number the person was told; a different number now changes nothing (409 CHANGED).
         * POST /admin/collection/:collectionId/contacts/bulk
         *
         * ```typescript
         * await contacts.admin.bulk({ collectionId, action: 'delete', ids: ticked })
         * await contacts.admin.bulk({ collectionId, action: 'delete', where: view, expected: 2431 })
         * ```
         */
        function bulk(params: {
            collectionId: string;
        } & ContactBulkInput): Promise<ContactBulkResult>;
        /**
         * Create a contact (admin only). Every field is optional; a contact normally has an email or a phone. To
         * avoid a duplicate when the person may already be there, use `contacts.admin.upsert`.
         */
        function create(params: {
            collectionId: string;
        } & ContactInput): Promise<Contact>;
        /**
         * The collection's contacts, a page at a time (admin only). Pass `includeDeleted: true` to include
         * deleted contacts. For filters, sorting and totals use `contacts.admin.query` or `contacts.admin.search`.
         * GET /admin/collection/:collectionId/contacts
         *
         * @example
         * ```typescript
         * let page = await contacts.admin.list({ collectionId: 'coll_123', limit: 50 })
         * page.items // Contact[]
         * while (page.nextCursor) page = await contacts.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
         * ```
         */
        function list(named: {
            collectionId: string;
        } & (ListOptions & {
            includeDeleted?: boolean;
        })): Promise<ListResult<Contact>>;
        /**
         * Search the collection's contacts (admin only), a page at a time: free text (`q`, with `typeahead`
         * for search-as-you-type), or filters on email, phone, id, tags, source and custom fields. Filter by
         * when the contact was created with a range: `createdAt: { gte, lte }`.
         * GET /admin/collection/:collectionId/contacts/search
         *
         * @example
         * ```typescript
         * let page = await contacts.admin.search({ collectionId, q: 'joh', typeahead: true, limit: 20 })
         * page.items // Contact[]
         * if (page.nextCursor) page = await contacts.admin.search({ collectionId, q: 'joh', typeahead: true, limit: 20, cursor: page.nextCursor })
         *
         * // Contacts created in November
         * await contacts.admin.search({ collectionId, createdAt: { gte: '2026-11-01T00:00:00Z', lte: '2026-11-30T23:59:59Z' } })
         * ```
         */
        function search({ collectionId, tags, tagsAll, ...rest }: ContactSearchOptions): Promise<ListResult<Contact>>;
        /** One contact by id (admin only). `includeDeleted` also finds a deleted one. */
        function get(contactId: string, named: {
            collectionId: string;
        } & {
            includeDeleted?: boolean;
        }): Promise<Contact>;
        /**
         * Change a contact: only the fields given (admin only).
         *
         * **Merges:** `customFields` is merged into the stored one, key by key (one level). `tags` and `externalIds` are replaced whole.
         */
        function update(contactId: string, params: {
            collectionId: string;
        } & ContactInput): Promise<Contact>;
        /** Delete a contact (admin only). */
        function remove(contactId: string, params: {
            collectionId: string;
        }): Promise<Deleted>;
        /**
         * The contact with exactly this email; or, when no email is given, with this phone (admin only). Throws a
         * 404 `NOT_FOUND` when nobody has it, and a 400 when neither is given. A deleted contact is found too:
         * check its `deletedAt`. For a partial match use `contacts.admin.search`.
         */
        function resolve(named: {
            collectionId: string;
        } & {
            email?: string;
            phone?: string;
        }): Promise<Contact>;
        /**
         * Find the contact with this email (or, failing that, this phone), or create one from what is given (admin
         * only). A contact that is already there comes back unchanged: nothing given overwrites it.
         */
        function upsert(params: {
            collectionId: string;
        } & ContactInput): Promise<Contact>;
        /**
         * Erase a contact's personal details for good, as a data-protection request requires (admin only). Unlike
         * `remove`, this can't be undone.
         */
        function erase(contactId: string, params: {
            collectionId: string;
        }): Promise<Contact>;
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
         * const { items: pairs } = await contacts.admin.listDuplicates({ collectionId })
         * for (const pair of pairs) {
         *   await contacts.admin.merge(pair.keep.id, { collectionId, fromContactId: pair.merge.id })
         * }
         * ```
         */
        function listDuplicates(named: {
            collectionId: string;
        } & ListOptions): Promise<ContactDuplicatesResult>;
        /**
         * Admin: what the business's apps show about one person (their person panels), filled now. A panel that
         * was slow or failed has a `problem` and no `payload`. docs/person-panels.md
         * GET /admin/collection/:collectionId/contacts/:contactId/panels
         */
        function listPanels(params: {
            collectionId: string;
            contactId: string;
        }): Promise<ListResult<PersonPanel>>;
        /**
         * Admin: the whole list behind one person panel that has a `tab`, a page at a time. docs/person-panels.md
         * GET /admin/collection/:collectionId/contacts/:contactId/panels/:appId/:panelId/items
         */
        function listPanelItems(named: {
            collectionId: string;
            contactId: string;
            appId: string;
            panelId: string;
        } & ListOptions): Promise<ListResult<AdminCardItem>>;
        /**
         * Admin: run one of a person panel's actions (a button that has `run`). The app does it, and answers with the
         * panel as it now stands. Ask the person first; the SDK's card view does. docs/person-panels.md
         * POST /admin/collection/:collectionId/contacts/:contactId/panels/:appId/:panelId/action
         */
        function runPanelAction(panelId: string, params: {
            collectionId: string;
            contactId: string;
            appId: string;
            action: string;
            input?: Record<string, unknown>;
        }): Promise<AdminCardActionResult>;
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
        function merge(keepContactId: string, params: {
            collectionId: string;
            fromContactId: string;
        }): Promise<ContactMergeResult>;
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
         *   contactId = (await contacts.admin.linkLogin(userId, { collectionId })).contactId
         * } catch (err) {
         *   if (err.statusCode !== 404) throw err
         *   contactId = (await contacts.admin.create({ collectionId, userId, source: 'my-service' })).contactId
         * }
         * ```
         */
        function linkLogin(userId: string, params: {
            collectionId: string;
        }): Promise<ContactLinkLoginResult>;
        /** The user account behind a user id, as far as the business may see it (admin only). */
        function getUser(userId: string, params: {
            collectionId: string;
        }): Promise<UserSearchResult>;
        /**
         * The companies a person is at, their primary one first (admin only). All of them come in one page:
         * `nextCursor` is always null. People's past companies are left out unless you pass
         * `includeEnded: true`. The primary one is also on the contact itself, as `companyId`.
         * GET /admin/collection/:collectionId/contacts/:contactId/companies
         *
         * For the people at a company, see `companies.contacts.admin.list`.
         */
        function listCompanies(named: {
            collectionId: string;
            contactId: string;
            includeEnded?: boolean;
        }): Promise<ListResult<ContactCompany>>;
    }
    /**
     * The admin functions or the public ones, by the `isAdmin` the host passed in:
     * `contacts.adminIf(isAdmin).upsert(…)`. Always admin is `contacts.admin.upsert(…)`; always public is
     * `contacts.upsert(…)`. Only functions both have can be called through it. It makes no request.
     */
    function adminIf(isAdmin: true): typeof admin;
    function adminIf(isAdmin: false): typeof contacts;
    function adminIf(isAdmin: boolean): typeof admin | typeof contacts;
}
