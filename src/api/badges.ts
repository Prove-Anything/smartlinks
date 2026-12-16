import { request, post } from "../http"
import type {
  Badge, BadgeIssueInput, BadgeIssued, BadgeListOptions, OperativeCreateInput, Operative,
  StepInInput, StepIn, StepInChallenge,
} from "../types/badges"
import type { ListResult } from "../types/list"

const enc = encodeURIComponent

function qs(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  const s = qs.toString()
  return s ? `?${s}` : ''
}

/**
 * Badges: a person's key for stepping in on a shared device. Badges are their own tool, not tags.
 *
 * - **Stepping in** (on a paired device): the device reads a badge and gets a step-in. The person then
 *   acts as themselves for one action or a few minutes, never with more than the device may do. A
 *   step-in is never a sign-in: send its token with a function call (`functions.call(…, { stepIn })`),
 *   and only functions that declare `signIn: 'named' | 'tap' | 'present'` accept it.
 * - **The business's own calls** (`list`, `issue`, `revoke`, `operatives.*`) need an admin sign-in.
 *
 * Only for a site with its own logins. See docs/badges.md.
 */
export namespace badges {
  const pub = (c: string) => `/public/collection/${enc(c)}/badges`
  const adm = (c: string) => `/admin/collection/${enc(c)}/badges`

  /**
   * Step in on this device with what it read. The device must be paired here, or signed in by someone
   * in one of the site's device user groups.
   *
   * @example
   * ```typescript
   * // A printed QR badge, where the site allows `named`:
   * const s = await badges.stepIn({ collectionId, level: 'named', code: scanned })
   * await functions.call('clockIn', { collectionId, stepIn: s.token })
   * // A signed NFC tap (the d and c from the badge's URL):
   * const t = await badges.stepIn({ collectionId, level: 'tap', badgeId, d, c })
   * ```
   * @throws `STEP_IN_OFF`, `NOT_A_DEVICE`, `DEVICE_NOT_PAIRED`, `BADGE_NOT_ACCEPTED`, `PERSON_NOT_ACTIVE`, `TOO_MANY_TRIES`, `STEP_IN_UNAVAILABLE`
   */
  export async function stepIn(params: { collectionId: string } & StepInInput): Promise<StepIn> {
    const { collectionId, ...input } = params
    return post<StepIn>(`${pub(collectionId)}/stepIn`, input)
  }

  /**
   * The first half of the strongest level, `present` (our native app talks to the chip): send the
   * chip's first answer, get the command to send back to it. Then `stepIn({ collectionId, level: 'present', challengeId, block })`
   * with the chip's second answer. Good for 60 seconds.
   */
  export async function challenge(params: { collectionId: string; chipUid: string; block: string }): Promise<StepInChallenge> {
    const { collectionId, ...input } = params
    return post<StepInChallenge>(`${pub(collectionId)}/challenge`, input)
  }

  /** Step out: end a step-in now. */
  export async function stepOut(params: { collectionId: string; token: string }): Promise<{ ended: boolean }> {
    return post<{ ended: boolean }>(`${pub(params.collectionId)}/stepOut`, {}, { 'X-SL-Step-In': params.token })
  }

  /** People who only step in with a badge: no password, no sign-in anywhere (admin). */
  export namespace operatives {

    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    export namespace admin {
      /**
       * Add someone who only steps in (admin): a user with no way to sign in, their contact, their user groups.
       * @example
       * ```typescript
       * const jane = await badges.operatives.admin.create({ collectionId, firstName: 'Jane', lastName: 'Smith', userGroups: ['pickers'] })
       * await badges.admin.issue({ collectionId, userId: jane.userId, kind: 'qr' })
       * ```
       */
      export async function create(params: { collectionId: string } & OperativeCreateInput): Promise<Operative> {
        const { collectionId, ...input } = params
        return post<Operative>(`${adm(collectionId)}/operatives`, input)
      }

      /** Switch someone off (admin): their step-ins end and no badge of theirs works. */
      export async function disable(userId: string, params: { collectionId: string }): Promise<{ userId: string; disabled: boolean }> {
        return post(`${adm(params.collectionId)}/operatives/${enc(userId)}/disable`, {})
      }

      /** Switch someone back on (admin). */
      export async function enable(userId: string, params: { collectionId: string }): Promise<{ userId: string; disabled: boolean }> {
        return post(`${adm(params.collectionId)}/operatives/${enc(userId)}/enable`, {})
      }
    }
    }

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /** The business's badges (admin), a page at a time. `userId` for one person's. */
    export async function list(params: { collectionId: string } & BadgeListOptions): Promise<ListResult<Badge>> {
      const { collectionId, userId, includeEnded, limit, cursor } = params
      return request<ListResult<Badge>>(`${adm(collectionId)}${qs({ userId, includeEnded: includeEnded || undefined, limit, cursor })}`)
    }

    /** One badge (admin). */
    export async function get(badgeId: string, params: { collectionId: string }): Promise<Badge> {
      return request<Badge>(`${adm(params.collectionId)}/${enc(badgeId)}`)
    }

    /**
     * Give someone a badge (admin). A `qr` badge's code comes back this once, to print.
     * @throws `DUPLICATE` when the chip or code is already someone's active badge; `OWN_LOGINS_REQUIRED`
     */
    export async function issue(params: { collectionId: string } & BadgeIssueInput): Promise<BadgeIssued> {
      const { collectionId, ...input } = params
      return post<BadgeIssued>(adm(collectionId), input)
    }

    /** End a badge (admin): lost, returned or revoked. The person's step-ins end with it. */
    export async function revoke(badgeId: string, params: { collectionId: string; reason?: 'lost' | 'returned' | 'revoked' }): Promise<Badge> {
      return post<Badge>(`${adm(params.collectionId)}/${enc(badgeId)}/revoke`, { reason: params.reason || 'revoked' })
    }
  }
}
