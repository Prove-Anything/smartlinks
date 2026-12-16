import { checkArgs } from "../args"
import { request, post, put, patch, del } from "../http";
import {
  ClaimSetScope,
  ClaimSetRangeScope,
  ClaimSetRange,
  CreateClaimSetRangeRequest,
  UpdateClaimSetRangeRequest,
  ClaimSetRangeTag,
  ClaimSetRangeNextTag,
  ImportClaimSetRangeUidsRequest,
  ImportClaimSetRangeUidsResponse,
  AssignClaimSetRangeRequest,
  AddClaimSetRangeMemberRequest,
  AddClaimSetRangeMemberResponse,
  CloseClaimSetRangeResponse,
  AssignClaimSetRangeResponse,
  ClaimSetRangeFile,
  UpdateClaimDataRequest,
  AssignClaimsRequest,
  CreateClaimSetTagRequest,
  CreateClaimSetTagResponse,
  CreateClaimSetRequest,
  UpdateClaimSetRequest,
  ClaimSet,
  ClaimSetReport,
  ClaimSetTagSummary,
  AssignClaimsResponse,
  UpdateClaimDataResponse,
  ImportClaimSetTagsRequest,
  ImportClaimSetTagsResponse,
} from "../types";
import type { ListResult, ListOptions } from "../types/list";
import { listQuery } from "../list";
import type { Deleted } from "../types/common";

/**
 * Returns the base path for claim set endpoints.
 * When collectionId is provided, routes to the collection-scoped admin API.
 * When omitted, routes to the user-scoped admin API (global claim sets).
 */
function base(collectionId?: string): string {
  return collectionId
    ? `/admin/collection/${encodeURIComponent(collectionId)}/claimSet`
    : `/admin/claimSet`;
}

/** The range API's base for a scope: a collection's own sets, or a partner's sets. */
function rangesBase(scope: ClaimSetScope, claimSetId: string): string {
  const root = 'partnerId' in scope
    ? `/admin/partner/${encodeURIComponent(scope.partnerId)}/claimSet`
    : base(scope.collectionId)
  return `${root}/${encodeURIComponent(claimSetId)}/ranges`
}

/**
 * Sets of tag codes (QR and NFC): the sets, the tags in them, and the ranges of tags handed to products or to
 * other collections.
 */
export namespace claimSets {

  // ─── Ranges: mint, print, receive, assign ──────────────────────────────────────────────────────
  // A range is a named, contiguous block of tags in one claim set. Scope: { collectionId } for a
  // collection's own sets, { partnerId } for a partner's sets (see partner.*). Owners and admins mint,
  // export, import and program; assigners assign. Responses are never cached (they carry keys).
  /**
   * Ranges of a claim set's tags: reserve a range, follow it through its stages, and say which product or
   * collection its tags belong to.
   */
  export namespace ranges {
    /** Take the scope and the set out of a call's object; what is left is the call's own. */
    function inSet<T extends ClaimSetRangeScope>(params: T): { at: string; rest: Omit<T, 'collectionId' | 'partnerId' | 'claimSetId'> } {
      const { collectionId, partnerId, claimSetId, ...rest } = params as any
      const scope = (partnerId ? { partnerId } : { collectionId }) as ClaimSetScope
      return { at: rangesBase(scope, claimSetId), rest }
    }
    const one = (at: string, rangeId: string) => `${at}/${encodeURIComponent(rangeId)}`

    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    export namespace admin {
      /**
       * The ranges in a set, lowest index first, a page at a time (50 unless you give a `limit`). Returns
       * `{ items, nextCursor }`: the ranges are in `items`; pass `nextCursor` back as `cursor` for the next
       * page (`null` means that was the last one).
       *
       * @example
       * ```typescript
       * let page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50 })
       * while (page.nextCursor) {
       *   page = await claimSets.ranges.admin.list({ collectionId: 'coll_123', claimSetId: '12', limit: 50, cursor: page.nextCursor })
       * }
       * ```
       */
      export async function list(params: ClaimSetRangeScope & ListOptions): Promise<ListResult<ClaimSetRange>> {
        checkArgs("claimSets.ranges.admin.list({ collectionId | partnerId, claimSetId, … })", arguments, false)
        const { at, rest } = inSet(params)
        return request<ListResult<ClaimSetRange>>(`${at}${listQuery({ limit: rest.limit, cursor: rest.cursor })}`)
      }

      /** Reserve the set's next indexes and mint a code (and, for NTAG 424, a key) for each. */
      export async function create(params: ClaimSetRangeScope & CreateClaimSetRangeRequest): Promise<ClaimSetRange> {
        checkArgs("claimSets.ranges.admin.create({ collectionId | partnerId, claimSetId, … })", arguments, false)
        const { at, rest } = inSet(params)
        return post<ClaimSetRange>(at, rest)
      }

      /** One range, with its counts refreshed. */
      export async function get(rangeId: string, params: ClaimSetRangeScope): Promise<ClaimSetRange> {
        checkArgs("claimSets.ranges.admin.get(rangeId, { collectionId | partnerId, claimSetId })", arguments, true)
        return request<ClaimSetRange>(one(inSet(params).at, rangeId))
      }

      /** Name, notes, order details, or a stage move (sent to the printer, received). */
      export async function update(rangeId: string, params: ClaimSetRangeScope & UpdateClaimSetRangeRequest): Promise<ClaimSetRange> {
        checkArgs("claimSets.ranges.admin.update(rangeId, { collectionId | partnerId, claimSetId, … })", arguments, true)
        const { at, rest } = inSet(params)
        return patch<ClaimSetRange>(one(at, rangeId), rest)
      }

      /** Finish minting a range that was interrupted. */
      export async function resume(rangeId: string, params: ClaimSetRangeScope): Promise<ClaimSetRange> {
        checkArgs("claimSets.ranges.admin.resume(rangeId, { collectionId | partnerId, claimSetId })", arguments, true)
        return post<ClaimSetRange>(`${one(inSet(params).at, rangeId)}/resume`, {})
      }

      /** Close an open range: it becomes a range with the quantity it reached (removed if nothing was minted). */
      export async function close(rangeId: string, params: ClaimSetRangeScope): Promise<CloseClaimSetRangeResponse> {
        checkArgs("claimSets.ranges.admin.close(rangeId, { collectionId | partnerId, claimSetId })", arguments, true)
        return post<CloseClaimSetRangeResponse>(`${one(inSet(params).at, rangeId)}/close`, {})
      }

      /**
       * Put an existing tag of the set into a group (by code or chip UID), assigning it if a collection is given.
       * `toCollectionId` is the collection the tag is assigned to; `collectionId` (or `partnerId`) says whose set it is.
       */
      export async function addMember(
        params: ClaimSetRangeScope & { groupId: string; toCollectionId?: string } & Omit<AddClaimSetRangeMemberRequest, 'collectionId'>
      ): Promise<AddClaimSetRangeMemberResponse> {
        checkArgs("claimSets.ranges.admin.addMember({ collectionId | partnerId, claimSetId, groupId, toCollectionId?, … })", arguments, false)
        const { at, rest } = inSet(params)
        const { groupId, toCollectionId, ...body } = rest
        return post<AddClaimSetRangeMemberResponse>(`${one(at, groupId)}/members`, toCollectionId === undefined ? body : { ...body, collectionId: toCollectionId })
      }

      /** Take a tag out of a group. Its assignment is left as it is. */
      export async function removeMember(code: string, params: ClaimSetRangeScope & { groupId: string }): Promise<{ range: ClaimSetRange }> {
        checkArgs("claimSets.ranges.admin.removeMember(code, { collectionId | partnerId, claimSetId, groupId })", arguments, true)
        const { at, rest } = inSet(params)
        return del<{ range: ClaimSetRange }>(`${one(at, rest.groupId)}/members/${encodeURIComponent(code)}`)
      }

      /**
       * The range's tags in index order, a page at a time (200 unless you give a `limit`, at most 1000).
       * Returns `{ items, nextCursor }`: pass `nextCursor` back as `cursor` for the next page; `null` means
       * that was the last one. `keys: true` includes each tag's key (owners and admins only).
       *
       * @example
       * ```typescript
       * let page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500 })
       * while (page.nextCursor) {
       *   page = await claimSets.ranges.admin.tags({ collectionId, claimSetId: '12', rangeId, limit: 500, cursor: page.nextCursor })
       * }
       * ```
       */
      export async function tags(params: ClaimSetRangeScope & { rangeId: string; keys?: boolean } & ListOptions): Promise<ListResult<ClaimSetRangeTag>> {
        checkArgs("claimSets.ranges.admin.tags({ collectionId | partnerId, claimSetId, rangeId, … })", arguments, false)
        const { at, rest } = inSet(params)
        const qs = listQuery({ limit: rest.limit, cursor: rest.cursor, keys: rest.keys ? '1' : undefined })
        return request<ListResult<ClaimSetRangeTag>>(`${one(at, rest.rangeId)}/tags${qs}`)
      }

      /** The next tag to program on a phone (lowest index without a chip), with its URL and key. */
      export async function next(rangeId: string, params: ClaimSetRangeScope): Promise<ClaimSetRangeNextTag> {
        checkArgs("claimSets.ranges.admin.next(rangeId, { collectionId | partnerId, claimSetId })", arguments, true)
        return request<ClaimSetRangeNextTag>(`${one(inSet(params).at, rangeId)}/next`)
      }

      /** Record the chip a phone just programmed with this code. */
      export async function recordTag(
        code: string,
        params: ClaimSetRangeScope & { rangeId: string; uid: string; data?: Record<string, unknown>; /** A plain (NTAG 21x) tag's write password, kept with the tag */ password?: string }
      ): Promise<{ tag: ClaimSetRangeTag; range: ClaimSetRange }> {
        checkArgs("claimSets.ranges.admin.recordTag(code, { collectionId | partnerId, claimSetId, rangeId, uid, … })", arguments, true)
        const { at, rest } = inSet(params)
        const { rangeId, ...body } = rest
        return put<{ tag: ClaimSetRangeTag; range: ClaimSetRange }>(`${one(at, rangeId)}/tags/${encodeURIComponent(code)}`, body)
      }

      /**
       * The printer file (CSV text in `csv`). Carries the tags' keys: don't keep it around. A computed set's
       * run downloads in parts: `from` / `to` are indexes inside the range, up to 200,000 tags a file.
       */
      export async function exportFile(rangeId: string, params: ClaimSetRangeScope & { from?: number; to?: number }): Promise<ClaimSetRangeFile> {
        checkArgs("claimSets.ranges.admin.exportFile(rangeId, { collectionId | partnerId, claimSetId, from?, to? })", arguments, true)
        const { at, rest } = inSet(params)
        const q = new URLSearchParams({ as: 'json' })
        if (rest.from !== undefined) q.set('from', String(rest.from))
        if (rest.to !== undefined) q.set('to', String(rest.to))
        return request<ClaimSetRangeFile>(`${one(at, rangeId)}/export?${q.toString()}`)
      }

      /** The manufacturer's instruction sheet: PDF (base64) or Markdown. */
      export async function instructions(rangeId: string, params: ClaimSetRangeScope & { format?: 'pdf' | 'md' }): Promise<ClaimSetRangeFile> {
        checkArgs("claimSets.ranges.admin.instructions(rangeId, { collectionId | partnerId, claimSetId, format? })", arguments, true)
        const { at, rest } = inSet(params)
        return request<ClaimSetRangeFile>(`${one(at, rangeId)}/instructions?format=${rest.format || 'pdf'}&as=json`)
      }

      /** The manufacturer's file back: check it (commit false), then write the chip UIDs (commit true). */
      export async function importUids(rangeId: string, params: ClaimSetRangeScope & ImportClaimSetRangeUidsRequest): Promise<ImportClaimSetRangeUidsResponse> {
        checkArgs("claimSets.ranges.admin.importUids(rangeId, { collectionId | partnerId, claimSetId, … })", arguments, true)
        const { at, rest } = inSet(params)
        return post<ImportClaimSetRangeUidsResponse>(`${one(at, rangeId)}/import`, rest)
      }

      /**
       * Point the range (or from–to within it) at a collection / product / batch, or clear it. `toCollectionId` is
       * the collection the tags go to; `collectionId` (or `partnerId`) says whose set it is.
       */
      export async function assign(
        rangeId: string,
        params: ClaimSetRangeScope & { toCollectionId?: string } & Omit<AssignClaimSetRangeRequest, 'collectionId'>
      ): Promise<AssignClaimSetRangeResponse> {
        checkArgs("claimSets.ranges.admin.assign(rangeId, { collectionId | partnerId, claimSetId, toCollectionId?, … })", arguments, true)
        const { at, rest } = inSet(params)
        const { toCollectionId, ...body } = rest
        return post<AssignClaimSetRangeResponse>(`${one(at, rangeId)}/assign`, toCollectionId === undefined ? body : { ...body, collectionId: toCollectionId })
      }
    }
    }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * Get all claim sets, a page at a time. Returns `{ items, nextCursor }`: the claim sets are in `items`;
     * pass `nextCursor` back as `cursor` for the next page (`null` means that was the last one).
     * When collectionId is provided, returns claim sets for that collection.
     * When omitted, returns all claim sets owned by the authenticated user.
     * @param collectionId – Optional collection identifier
     * @param options – `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * let page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50 })
     * while (page.nextCursor) page = await claimSets.admin.list({ collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     *
     * // Your own claim sets (no collection)
     * const { items } = await claimSets.admin.list({ limit: 50 })
     * ```
     */
    export async function list(params: { collectionId?: string } & ListOptions = {}): Promise<ListResult<any>> {
      checkArgs("claimSets.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...options } = params
      return request<ListResult<any>>(`${base(collectionId)}${listQuery({ limit: options.limit, cursor: options.cursor })}`);
    }

    /**
     * Get a specific claim set by ID. A removed set is still returned, with `deleted: true`.
     * @param claimSetId – The claim set identifier
     * @param collectionId – Optional collection identifier; omit for user-scoped access
     */
    export async function get(claimSetId: string, params: { collectionId?: string } = {}): Promise<ClaimSet> {
      checkArgs("claimSets.admin.get(claimSetId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<ClaimSet>(`${base(collectionId)}/${encodeURIComponent(claimSetId)}`);
    }

    /**
     * Create a new claim set.
     * When collectionId is provided, creates it scoped to that collection.
     * When omitted, creates a global user-owned claim set.
     * @param params – Claim set creation parameters
     * @param collectionId – Optional collection identifier
     */
    export async function create(named: { collectionId?: string } & CreateClaimSetRequest): Promise<ClaimSet> {
      checkArgs("claimSets.admin.create({ collectionId, … })", arguments, false)
      const { collectionId, ...params } = named
      return post<ClaimSet>(base(collectionId), params);
    }

    /**
     * Update a claim set. Send `written` back unchanged when you are not adding codes: the server works
     * the new count out from the one you send.
     * @param claimSetId – The claim set identifier
     * @param params – Fields to update
     * @param collectionId – Optional collection identifier; omit for user-scoped access
     */
    export async function update(claimSetId: string, named: { collectionId?: string } & UpdateClaimSetRequest = {}): Promise<ClaimSet> {
      checkArgs("claimSets.admin.update(claimSetId, { collectionId, … })", arguments, true)
      const { collectionId, ...params } = named
      return put<ClaimSet>(`${base(collectionId)}/${encodeURIComponent(claimSetId)}`, params);
    }

    /**
     * Delete (soft-delete) a claim set.
     * @param claimSetId – The claim set identifier
     * @param collectionId – Optional collection identifier; omit for user-scoped access
     */
    export async function remove(claimSetId: string, params: { collectionId?: string } = {}): Promise<Deleted> {
      checkArgs("claimSets.admin.remove(claimSetId, { collectionId })", arguments, true)
      const { collectionId } = params
      return del<Deleted>(`${base(collectionId)}/${encodeURIComponent(claimSetId)}`);
    }

    /**
     * A claim set's tags: the tags are in `items`, with the claim set's own fields beside them. 50 a page
     * unless you say (at most 1000); follow `nextCursor`, or use `all()`, for the rest.
     * Without a collectionId (your own claim set) each item is the tag's record; with one, each item is
     * `{ code }`, with the tag's `key` too for a secure set.
     * @param claimSetId – The claim set identifier
     * @param collectionId – Optional collection identifier; omit for user-scoped access
     * @param options – `limit` and `cursor`
     */
    export async function listTags(params: { claimSetId: string; collectionId?: string } & ListOptions): Promise<ListResult<any> & Record<string, any>> {
      checkArgs("claimSets.admin.listTags({ claimSetId, collectionId, … })", arguments, false)
      const { claimSetId, collectionId, ...options } = params
      return request<ListResult<any> & Record<string, any>>(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/tags${listQuery({ limit: options.limit, cursor: options.cursor })}`);
    }

    /**
     * Get assigned tags for a claim set — tags soft-assigned to a collection or product. Returns
     * `{ items, nextCursor }` with the claim set's own fields (`id`, `name`, …) beside them: the tags are
     * in `items`, a page at a time. Pass `nextCursor` back as `cursor` for the next page (`null` means that
     * was the last one).
     * @param claimSetId – The claim set identifier
     * @param collectionId – Optional collection identifier; omit for user-scoped access
     * @param options – `limit` (default 50) and `cursor`
     *
     * @example
     * ```typescript
     * let page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50 })
     * console.log(`Assigned tags of ${page.name}:`, page.items)
     * while (page.nextCursor) {
     *   page = await claimSets.admin.listAssignedTags({ claimSetId: '12', collectionId: 'coll_123', limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    export async function listAssignedTags(params: { claimSetId: string; collectionId?: string } & ListOptions): Promise<ListResult<any> & Record<string, any>> {
      checkArgs("claimSets.admin.listAssignedTags({ claimSetId, collectionId, … })", arguments, false)
      const { claimSetId, collectionId, ...options } = params
      return request<ListResult<any> & Record<string, any>>(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/assignedTags${listQuery({ limit: options.limit, cursor: options.cursor })}`);
    }

    /**
     * Create a single tag inside a claim set.
     * @param claimSetId – The claim set identifier
     * @param data – Tag creation parameters
     * @param collectionId – Optional collection identifier; omit for user-scoped access
     */
    export async function createTag(params: { claimSetId: string; collectionId?: string } & CreateClaimSetTagRequest
    ): Promise<CreateClaimSetTagResponse> {
      checkArgs("claimSets.admin.createTag({ claimSetId, collectionId, … })", arguments, false)
      const { claimSetId, collectionId, ...data } = params
      return post<CreateClaimSetTagResponse>(
        `${base(collectionId)}/${encodeURIComponent(claimSetId)}/createTag`,
        data
      );
    }

    /**
     * Bulk import tags into a claim set.
     * @param claimSetId – The claim set identifier
     * @param data – Import parameters: tags array and optional mode ("upsert" | "replace")
     * @param collectionId – Optional collection identifier; omit for user-scoped access
     */
    export async function importTags(claimSetId: string, params: { collectionId?: string } & ImportClaimSetTagsRequest
    ): Promise<ImportClaimSetTagsResponse> {
      checkArgs("claimSets.admin.importTags(claimSetId, { collectionId, … })", arguments, true)
      const { collectionId, ...data } = params
      return post<ImportClaimSetTagsResponse>(
        `${base(collectionId)}/${encodeURIComponent(claimSetId)}/importTags`,
        data
      );
    }

    // ─── Collection-scoped-only operations ──────────────────────────────────────

    /**
     * How many times each code of a claim set has been tapped (collection-scoped): code id to its count.
     * Codes never tapped are left out.
     * @param collectionId – The collection identifier
     * @param claimSetId – The claim set identifier
     */
    export async function getReport(claimSetId: string, params: { collectionId: string }): Promise<ClaimSetReport> {
      checkArgs("claimSets.admin.getReport(claimSetId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request<ClaimSetReport>(`${base(collectionId)}/${encodeURIComponent(claimSetId)}/report`);
    }

    /**
     * The claim sets a collection uses, and for each how many of its codes are assigned here and to what.
     * @param collectionId – The collection identifier
     */
    export async function getTagSummary(params: { collectionId: string }): Promise<ClaimSetTagSummary> {
      checkArgs("claimSets.admin.getTagSummary({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<ClaimSetTagSummary>(`${base(collectionId)}/tagSummary`);
    }

    /**
     * The tag summary (as `getTagSummary`), with the codes assigned to one product added as `tags` on each
     * set that has some. For a secure set those codes include each tag's key.
     * @param collectionId – The collection identifier
     * @param data – The product to look for
     */
    export async function getTagSummaryForProduct(params: { collectionId: string } & { productId: string }): Promise<ClaimSetTagSummary> {
      checkArgs("claimSets.admin.getTagSummaryForProduct({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      return post<ClaimSetTagSummary>(`${base(collectionId)}/tagQuery`, data);
    }

    /**
     * Assign a claim set's codes to a product (or clear them, with `clearClaim`): one code (`codeId`) or a
     * run of them (`start` to `end`). Answers the codes as they are afterwards; for one code, a single
     * item, which is null when there is no such code.
     * @param collectionId – The collection identifier
     * @param data – Claims assignment data
     */
    export async function assignClaims(params: { collectionId: string } & AssignClaimsRequest): Promise<AssignClaimsResponse> {
      checkArgs("claimSets.admin.assignClaims({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      return post<AssignClaimsResponse>(`${base(collectionId)}/${encodeURIComponent(data.id)}/assignClaims`, data);
    }

    /**
     * Save values on codes (collection-scoped). Answers one item per code asked for, in the same order;
     * null where there is no such code.
     * @param collectionId – The collection identifier
     * @param data – Claim data to update
     */
    export async function updateClaimData(params: { collectionId: string } & UpdateClaimDataRequest): Promise<UpdateClaimDataResponse> {
      checkArgs("claimSets.admin.updateClaimData({ collectionId, … })", arguments, false)
      const { collectionId, ...data } = params
      return post<UpdateClaimDataResponse>(`${base(collectionId)}/updateClaimData`, data);
    }
  }
}


