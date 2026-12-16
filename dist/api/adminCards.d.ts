import type { AdminCard, AdminCardsResponse, StudioHomeLayout } from "../types/adminCards.js";
/**
 * A collection's admin dashboard, built from cards its apps contribute: read the cards, refresh them and set
 * the layout.
 */
export declare namespace adminCards {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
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
        function list(params: {
            collectionId: string;
        }): Promise<AdminCardsResponse>;
        /** Recompute one card now (the card's "refresh" button). Rate-limited per card. */
        function refresh(cardId: string, params: {
            collectionId: string;
            appId: string;
        }): Promise<AdminCard>;
        /** Save the collection's dashboard layout (order, sizes, hidden cards) — every admin sees it. */
        function setLayout(params: {
            collectionId: string;
        } & StudioHomeLayout): Promise<StudioHomeLayout>;
    }
}
