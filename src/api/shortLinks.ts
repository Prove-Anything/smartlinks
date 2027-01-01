import { request, post, patch, del } from "../http"
import type {
  ShortLink, ShortLinkInput, ShortLinkUpdateInput, ShortLinkListOptions, ShortDomain, ShortLinkCodeCheck,
  ShortLinkOpens, ShortLinkOpensOptions, ShortLinkOpensDay, ShortLinkOpensRow,
} from "../types/shortLinks"
import type { ListResult } from "../types/list"
import { listQuery } from "../list"
import type { Deleted } from "../types/common"

const enc = encodeURIComponent

function query(params: Record<string, unknown>): string {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') q.set(k, String(v))
  const s = q.toString()
  return s ? `?${s}` : ''
}

/**
 * Short links (admin): a business's own short addresses, like bit.ly, on prv.bz, gtin.app or its own domain,
 * to any web address or to anything in SmartLinks (its front page, a product, an item, a page). The destination
 * can change after the code is printed; the code and domain never do. Opens are counted by day, with country,
 * city, device and channel (QR, NFC or link). See docs/short-links.md.
 *
 * @example
 * ```typescript
 * const link = await shortLinks.admin.create({ collectionId, target: { kind: 'product', productId }, name: 'Bottle neck tag' })
 * link.shortUrl            // https://prv.bz/Ab3x9Kq
 * `${link.shortUrl}?q`     // what to put in a QR code, so its opens count as QR
 * ```
 */
export namespace shortLinks {
  const adm = (c: string) => `/admin/collection/${enc(c)}/shortLinks`

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * The business's links, newest first (or most opened, `orderBy: [{ opens: 'desc' }]`), 50 at a time unless
     * you give a `limit` (at most 200). Pass `nextCursor` back as `cursor` for the next page.
     */
    export async function list(params: { collectionId: string } & ShortLinkListOptions): Promise<ListResult<ShortLink>> {
      const { collectionId, ...opts } = params
      return request<ListResult<ShortLink>>(`${adm(collectionId)}${listQuery(opts)}`)
    }

    /** One link. */
    export async function get(linkId: string, params: { collectionId: string }): Promise<ShortLink> {
      return request<ShortLink>(`${adm(params.collectionId)}/${enc(linkId)}`)
    }

    /**
     * Make a link. A web address is checked with Google Web Risk first.
     * @throws `shortLinks.code_taken` (409), `shortLinks.code_invalid` (400), `shortLinks.unsafe_url` (422),
     *   `shortLinks.daily_cap` (429: 500 new links a business a day), `shortLinks.target_invalid` (400)
     */
    export async function create(params: { collectionId: string } & ShortLinkInput): Promise<ShortLink> {
      const { collectionId, ...input } = params
      return post<ShortLink>(adm(collectionId), input)
    }

    /**
     * Change where a link goes, its name, campaign, UTM fields or end date, or pause it (`status: 'paused'`).
     *
     * **Replaces:** `target` and `utm` are each replaced whole by the one you send.
     * @throws `shortLinks.blocked` (403) for a link SmartLinks switched off
     */
    export async function update(linkId: string, params: { collectionId: string } & ShortLinkUpdateInput): Promise<ShortLink> {
      const { collectionId, ...input } = params
      return patch<ShortLink>(`${adm(collectionId)}/${enc(linkId)}`, input)
    }

    /** Delete a link: it stops working, its opens stay in the totals, and its code is never given out again. */
    export async function remove(linkId: string, params: { collectionId: string }): Promise<Deleted> {
      return del<Deleted>(`${adm(params.collectionId)}/${enc(linkId)}`)
    }

    /** Is a code of your own free on a domain? Codes are compared without case ("Summer" takes "summer"). */
    export async function checkCode(params: { collectionId: string; code: string; host?: string }): Promise<ShortLinkCodeCheck> {
      const { collectionId, ...q } = params
      return request<ShortLinkCodeCheck>(`${adm(collectionId)}/check${query(q)}`)
    }

    /**
     * Opens of one link: by day (with QR / NFC counts and unique visitors), or broken down by country, region,
     * city, device, os, browser, channel, referrer or language. Only people: link previews and bots are left out.
     */
    export async function opens(linkId: string, params: { collectionId: string } & ShortLinkOpensOptions): Promise<ShortLinkOpens<ShortLinkOpensDay | ShortLinkOpensRow>> {
      const { collectionId, ...q } = params
      return request<ShortLinkOpens<ShortLinkOpensDay | ShortLinkOpensRow>>(`${adm(collectionId)}/${enc(linkId)}/opens${query(q)}`)
    }

    /** Opens of all the business's links together, the same way as `opens`. */
    export async function opensAll(params: { collectionId: string } & ShortLinkOpensOptions): Promise<ShortLinkOpens<ShortLinkOpensDay | ShortLinkOpensRow>> {
      const { collectionId, ...q } = params
      return request<ShortLinkOpens<ShortLinkOpensDay | ShortLinkOpensRow>>(`${adm(collectionId)}/opens${query(q)}`)
    }

    /**
     * The short domains the business can make links on, in `items`. A small fixed set: it always comes back
     * whole, so there is no `limit` or `cursor` and `nextCursor` is always `null`.
     */
    export async function domains(params: { collectionId: string }): Promise<ListResult<ShortDomain>> {
      return request<ListResult<ShortDomain>>(`${adm(params.collectionId)}/domains`)
    }
  }
}
