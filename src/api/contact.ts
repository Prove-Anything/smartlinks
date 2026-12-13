import { checkArgs } from "../args"
import { request, post, del, patch } from "../http"
import { ContactResponse, ContactCreateRequest, ContactUpdateRequest, ContactSearchParams, PublicContactUpsertRequest, PublicContactUpsertResponse, UserSearchResponse, ContactPublic, ContactPatch, PublicGetMyContactResponse, PublicUpdateMyContactResponse, ContactSchemaResponse, ContactDuplicatesResponse, ContactMergeResponse, ContactLinkLoginResponse } from "../types"

import type { StandardQuery, QueryResult, QueryDescription } from "../types/query"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

export namespace contacts {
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
  export async function query(params: { collectionId: string } & StandardQuery
  ): Promise<QueryResult> {
    checkArgs("contacts.query({ collectionId, … })", arguments, false)
    const { collectionId, ...body } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/query`
    return post<QueryResult>(path, body)
  }

  /**
   * What a contacts query can use: its fields and what each can filter, sort, group or total.
   * GET /admin/collection/:collectionId/contacts/query
   */
  export async function queryFields(params: { collectionId: string }): Promise<QueryDescription> {
    checkArgs("contacts.queryFields({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/query`
    return request<QueryDescription>(path)
  }
  export async function create(params: { collectionId: string } & ContactCreateRequest): Promise<ContactResponse> {
    checkArgs("contacts.create({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts`
    return post<ContactResponse>(path, data)
  }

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
  export async function list(named: { collectionId: string } & (ListOptions & { includeDeleted?: boolean })
  ): Promise<ListResult<ContactResponse>> {
    checkArgs("contacts.list({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts${listQuery(params)}`
    return request<ListResult<ContactResponse>>(path)
  }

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
  export async function search({
    collectionId,
    tags,
    tagsAll,
    ...rest
  }: ContactSearchParams): Promise<ListResult<ContactResponse>> {
    // A comma list is sent the same way as an array: the parameter repeated.
    const many = (v?: string | string[]) =>
      v === undefined ? undefined : Array.isArray(v) ? v : v.split(",").map(t => t.trim())
    const qs = listQuery({ ...rest, tags: many(tags), tagsAll: many(tagsAll) })
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/search${qs}`
    return request<ListResult<ContactResponse>>(path)
  }

  export async function get(contactId: string, named: { collectionId: string } & { includeDeleted?: boolean }
  ): Promise<ContactResponse> {
    checkArgs("contacts.get(contactId, { collectionId, … })", arguments, true)
    const { collectionId, ...params } = named
    const query = new URLSearchParams()
    if (params?.includeDeleted !== undefined) query.set("includeDeleted", String(params.includeDeleted))
    const qs = query.toString()
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}${qs ? `?${qs}` : ""}`
    return request<ContactResponse>(path)
  }

  export async function update(contactId: string, params: { collectionId: string } & ContactUpdateRequest
  ): Promise<ContactResponse> {
    checkArgs("contacts.update(contactId, { collectionId, … })", arguments, true)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}`
    return patch<ContactResponse>(path, data)
  }

  export async function remove(contactId: string, params: { collectionId: string }): Promise<Deleted> {
    checkArgs("contacts.remove(contactId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}`
    return del<Deleted>(path)
  }

  export async function resolve(named: { collectionId: string } & { email?: string; phone?: string }
  ): Promise<ContactResponse> {
    checkArgs("contacts.resolve({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const query = new URLSearchParams()
    if (params.email) query.set("email", params.email)
    if (params.phone) query.set("phone", params.phone)
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/lookup?${query.toString()}`
    return request<ContactResponse>(path)
  }

  export async function upsert(params: { collectionId: string } & ContactCreateRequest
  ): Promise<ContactResponse> {
    checkArgs("contacts.upsert({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/upsert`
    return post<ContactResponse>(path, data)
  }

  // Public contact upsert (privacy-safe): returns only ok + contactId
  export async function publicUpsert(params: { collectionId: string } & PublicContactUpsertRequest
  ): Promise<PublicContactUpsertResponse> {
    checkArgs("contacts.publicUpsert({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/contact`
    return post<PublicContactUpsertResponse>(path, data)
  }

  // Public: Get "my" contact (requires auth bearer token)
  export async function publicGetMine(params: { collectionId: string }
  ): Promise<PublicGetMyContactResponse> {
    checkArgs("contacts.publicGetMine({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/contact/me`
    return request<PublicGetMyContactResponse>(path)
  }

  // Public: Update "my" contact (requires auth bearer token)
  export async function publicUpdateMine(params: { collectionId: string } & ContactPatch
  ): Promise<PublicUpdateMyContactResponse> {
    checkArgs("contacts.publicUpdateMine({ collectionId, … })", arguments, false)
    const { collectionId, ...data } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/contact/me`
    return patch<PublicUpdateMyContactResponse>(path, data)
  }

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
  export async function publicGetSchema(params: { collectionId: string }
  ): Promise<ContactSchemaResponse> {
    checkArgs("contacts.publicGetSchema({ collectionId })", arguments, false)
    const { collectionId } = params
    const path = `/public/collection/${encodeURIComponent(collectionId)}/contact/schema`
    return request<ContactSchemaResponse>(path)
  }

  export async function erase(contactId: string, params: { collectionId: string }): Promise<ContactResponse> {
    checkArgs("contacts.erase(contactId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(contactId)}/erase`
    return post<ContactResponse>(path, {})
  }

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
  export async function listDuplicates(named: { collectionId: string } & ListOptions
  ): Promise<ContactDuplicatesResponse> {
    checkArgs("contacts.listDuplicates({ collectionId, … })", arguments, false)
    const { collectionId, ...params } = named
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/duplicates${listQuery(params)}`
    return request<ContactDuplicatesResponse>(path)
  }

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
  export async function merge(keepContactId: string, params: { collectionId: string; fromContactId: string }
  ): Promise<ContactMergeResponse> {
    checkArgs("contacts.merge(keepContactId, { collectionId, fromContactId })", arguments, true)
    const { collectionId, fromContactId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/${encodeURIComponent(keepContactId)}/merge`
    return post<ContactMergeResponse>(path, { fromContactId })
  }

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
  export async function linkLogin(userId: string, params: { collectionId: string }
  ): Promise<ContactLinkLoginResponse> {
    checkArgs("contacts.linkLogin(userId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/contacts/link-login`
    return post<ContactLinkLoginResponse>(path, { userId })
  }

  // get user
  export async function getUser(userId: string, params: { collectionId: string }
  ): Promise<UserSearchResponse> {
    checkArgs("contacts.getUser(userId, { collectionId })", arguments, true)
    const { collectionId } = params
    const path = `/admin/collection/${encodeURIComponent(collectionId)}/owner/${encodeURIComponent(userId)}`
    return request<UserSearchResponse>(path)
  }
}
