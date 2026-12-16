import { checkArgs } from "../args"
import { request, post, patch } from "../http"
import type { WalletPass, WalletPassRef, WalletPassSummary, WalletPassContent, IssueWalletPassRequest } from "../types/wallet"
import type { ListResult, ListOptions } from "../types/list"
import { listQuery } from "../list"

/**
 * Wallet passes: an event ticket, booking, membership card or loyalty card in the person's Apple Wallet or
 * Google Wallet, branded from the site (docs/wallet-passes.md).
 *
 * - In a page: `walletPasses.addLinks({ collectionId, ref })` gives the signed-in person "Add to Wallet" links for their own
 *   booking (`{ type: 'booking', id }`), their membership card (`{ type: 'contact', id: 'me' }`), or a pass your app
 *   already issued them.
 * - In a server function: `ctx.sl.walletPasses.issue / update / void / message` (needs `sl:walletPasses:write`). Passes follow
 *   their booking: a move changes the date on the pass, a cancellation voids it.
 * - Admin: list, look up by QR code at the door, issue, change, void, message.
 */
export namespace walletPasses {
  const pub = (collectionId: string) => `/public/collection/${encodeURIComponent(collectionId)}/wallet`
  const adm = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/wallet`

  /**
   * "Add to Wallet" links for the signed-in person's pass about `ref` (made on first ask for a booking or a
   * membership card).
   *
   * @example
   * ```typescript
   * const { pass } = await walletPasses.addLinks({ collectionId: 'coll_123', ref: { type: 'booking', id: booking.id } })
   * if (pass.links.apple) appleButton.href = pass.links.apple
   * if (pass.links.google) googleButton.href = pass.links.google
   * ```
   * A guest who booked without signing in passes the booking's edit token instead (`opts.editToken`, returned when
   * they booked). The booking's own emails can also carry `{{ booking.walletLink }}`: a link to an "Add to Wallet"
   * page for that booking that needs no sign-in.
   *
   * @throws `SIGN_IN_REQUIRED`, `NOT_FOUND` (not theirs, or nothing issued yet), `BOOKING_NOT_ACTIVE`, `WALLET_OFF`
   */
  export async function addLinks(params: { collectionId: string; ref: WalletPassRef } & { editToken?: string }): Promise<{ ok: true; pass: WalletPassSummary }> {
    checkArgs("walletPasses.addLinks({ collectionId, ref, … })", arguments, false)
    const { collectionId, ref, ...opts } = params
    return post(`${pub(collectionId)}/links`, { ref, ...(opts?.editToken ? { editToken: opts.editToken } : {}) })
  }

  /**
   * The signed-in person's active passes on this site, with their links, a page at a time. Page with
   * `limit` (50 unless you say) and `cursor`.
   *
   * @example
   * ```typescript
   * let page = await walletPasses.mine({ collectionId: 'coll_123' })
   * page.items.map((pass) => pass.links.google)
   * while (page.nextCursor) page = await walletPasses.mine({ collectionId: 'coll_123', cursor: page.nextCursor })
   * ```
   */
  export async function mine(params: { collectionId: string } & ListOptions): Promise<ListResult<WalletPassSummary>> {
    checkArgs("walletPasses.mine({ collectionId, … })", arguments, false)
    const { collectionId, ...options } = params
    return request(`${pub(collectionId)}/mine${listQuery(options)}`)
  }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /** Which wallets are switched on (admin). */
    export async function status(params: { collectionId: string }): Promise<{ ok: true; google: boolean; apple: boolean }> {
      checkArgs("walletPasses.admin.status({ collectionId })", arguments, false)
      const { collectionId } = params
      return request(`${adm(collectionId)}/status`)
    }

    /**
     * Passes for one thing (`refType` + `refId`) or one person (`contactId`) (admin), a page at a time.
     * Page with `limit` (50 unless you say) and `cursor`. Voided passes are left out unless
     * `includeVoided` is true.
     *
     * @example
     * ```typescript
     * let page = await walletPasses.admin.list({ collectionId: 'coll_123', refType: 'event', refId: eventId, limit: 50 })
     * page.items // WalletPass[]
     * while (page.nextCursor) page = await walletPasses.admin.list({ collectionId: 'coll_123', refType: 'event', refId: eventId, limit: 50, cursor: page.nextCursor })
     * ```
     */
    export async function list(params: { collectionId: string } & (ListOptions & { refType?: string; refId?: string; contactId?: string; includeVoided?: boolean })): Promise<ListResult<WalletPass>> {
      checkArgs("walletPasses.admin.list({ collectionId, … })", arguments, false)
      const { collectionId, ...query } = params
      return request(`${adm(collectionId)}/passes${listQuery(query)}`)
    }

    /** One pass, with its links (admin). */
    export async function get(passId: string, params: { collectionId: string }): Promise<{ ok: true; pass: WalletPass }> {
      checkArgs("walletPasses.admin.get(passId, { collectionId })", arguments, true)
      const { collectionId } = params
      return request(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}`)
    }

    /**
     * The pass whose QR this is, for checking a ticket at the door (admin). `valid` is false for a voided pass.
     *
     * @example
     * ```typescript
     * const { pass, valid } = await walletPasses.admin.byCode(scannedValue, { collectionId: 'coll_123' })
     * ```
     */
    export async function byCode(code: string, params: { collectionId: string }): Promise<{ ok: true; pass: WalletPass; valid: boolean }> {
      checkArgs("walletPasses.admin.byCode(code, { collectionId })", arguments, true)
      const { collectionId } = params
      return request(`${adm(collectionId)}/code/${encodeURIComponent(code)}`)
    }

    /** Issue a pass (admin). Issuing again for the same thing, person and kind changes the existing pass. */
    export async function issue(params: { collectionId: string } & IssueWalletPassRequest): Promise<{ ok: true; pass: WalletPass }> {
      checkArgs("walletPasses.admin.issue({ collectionId, … })", arguments, false)
      const { collectionId, ...input } = params
      return post(`${adm(collectionId)}/passes`, input)
    }

    /** Change what a pass shows; both wallets follow (admin). */
    export async function update(passId: string, params: { collectionId: string } & Partial<Omit<WalletPassContent, "kind">>): Promise<{ ok: true; pass: WalletPass }> {
      checkArgs("walletPasses.admin.update(passId, { collectionId, … })", arguments, true)
      const { collectionId, ...fields } = params
      return patch(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}`, fields)
    }

    /** The pass no longer counts: shown as void on the phone (admin). */
    export async function voidPass(passId: string, params: { collectionId: string; reason?: string }): Promise<{ ok: true; pass: WalletPass }> {
      checkArgs("walletPasses.admin.voidPass(passId, { collectionId, reason })", arguments, true)
      const { collectionId, reason } = params
      return post(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}/void`, { reason })
    }

    /**
     * The same lock-screen message on every active pass for one thing, e.g. everyone holding a ticket for an event
     * (admin).
     *
     * @example
     * ```typescript
     * await walletPasses.admin.messageAll({ collectionId: 'coll_123', ref: { type: 'event', id: eventId }, header: 'Doors open', body: 'Doors open at 7pm' })
     * ```
     */
    export async function messageAll(params: { collectionId: string; ref: WalletPassRef } & { header?: string; body: string }): Promise<{ ok: true; passes: number; sent: number }> {
      checkArgs("walletPasses.admin.messageAll({ collectionId, ref, … })", arguments, false)
      const { collectionId, ref, ...msg } = params
      return post(`${adm(collectionId)}/message`, { ref, ...msg })
    }

    /** A lock-screen message on the pass (admin). */
    export async function message(passId: string, params: { collectionId: string } & { header?: string; body: string }): Promise<{ ok: true; sent: boolean; pass: WalletPass }> {
      checkArgs("walletPasses.admin.message(passId, { collectionId, … })", arguments, true)
      const { collectionId, ...msg } = params
      return post(`${adm(collectionId)}/passes/${encodeURIComponent(passId)}/message`, msg)
    }
  }
}
