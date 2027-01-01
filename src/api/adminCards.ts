// src/api/adminCards.ts
//
// Admin cards — a collection's dashboard, built from cards its installed apps contribute (plus the
// platform's own: products, contacts, visitors). See docs/admin-cards.md.
//
// One call loads the whole dashboard, served from a cache; stale cards are recomputed in the
// background and announced over SmartLinks Realtime as a `cards` change event:
//
//   const { items: cards } = await adminCards.admin.list({ collectionId })
//   realtime.onChange({ collectionId, where: { type: 'cards' } }, () => reload())
//
// Endpoints: /admin/collection/:collectionId/cards

import { checkArgs } from "../args"
import { request, post, put } from "../http"
import type { AdminCard, AdminCardActionResult, AdminCardsResult, StudioHomeLayout } from "../types/adminCards"

const base = (collectionId: string) => `/admin/collection/${encodeURIComponent(collectionId)}/cards`

/**
 * A collection's admin dashboard, built from cards its apps contribute: read the cards, refresh them and set
 * the layout.
 */
export namespace adminCards {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * The collection's dashboard: every card, in display order, with its cached payload and how fresh
     * it is (`state`). Never waits on slow cards — those come back `stale` / `pending` and arrive later
     * as a realtime `cards` change.
     *
     * Returns `{ items, nextCursor, hidden, layout }`: the cards to show are in `items`; `hidden` are the
     * cards the layout hides. The dashboard is not paged, so `nextCursor` is always `null`.
     *
     * @example
     * ```typescript
     * const { items: cards, hidden, layout } = await adminCards.admin.list({ collectionId })
     * ```
     */
    export async function list(params: { collectionId: string }): Promise<AdminCardsResult> {
      checkArgs("adminCards.admin.list({ collectionId })", arguments, false)
      const { collectionId } = params
      return request<AdminCardsResult>(base(collectionId))
    }

    /** Recompute one card now (the card's "refresh" button). Rate-limited per card. */
    export async function refresh(cardId: string, params: { collectionId: string; appId: string }): Promise<AdminCard> {
      checkArgs("adminCards.admin.refresh(cardId, { collectionId, appId })", arguments, true)
      const { collectionId, appId } = params
      return post<AdminCard>(`${base(collectionId)}/${encodeURIComponent(appId)}/${encodeURIComponent(cardId)}/refresh`, {})
    }

    /**
     * Run one of a card's actions (a button that has `run`): the app does it, and answers with the card as it now
     * stands. Ask the person first; the SDK's card view does. An app that says no throws with its own words.
     * POST /admin/collection/:collectionId/cards/:appId/:cardId/action
     */
    export async function runAction(cardId: string, params: { collectionId: string; appId: string; action: string; input?: Record<string, unknown> }): Promise<AdminCardActionResult> {
      checkArgs("adminCards.admin.runAction(cardId, { collectionId, appId, action, … })", arguments, true)
      const { collectionId, appId, ...body } = params
      return post<AdminCardActionResult>(`${base(collectionId)}/${encodeURIComponent(appId)}/${encodeURIComponent(cardId)}/action`, body)
    }

    /** Save the collection's dashboard layout (order, sizes, hidden cards) — every admin sees it. */
    export async function setLayout(params: { collectionId: string } & StudioHomeLayout): Promise<StudioHomeLayout> {
      checkArgs("adminCards.admin.setLayout({ collectionId, … })", arguments, false)
      const { collectionId, ...layout } = params
      return put<StudioHomeLayout>(`${base(collectionId)}/layout`, layout)
    }
  }
}
