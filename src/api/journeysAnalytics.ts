// src/api/journeysAnalytics.ts
import { checkArgs } from "../args"
import { post } from "../http"
import type {
  JourneyStatsRequest,
  JourneyStatsResponse,
  JourneyStepRecipientsRequest,
  JourneyFunnelReportRequest,
  JourneyFunnelReportResponse,
} from "../types/journeysAnalytics"
import type { ListResult } from "../types/list"

/** How a journey is doing: totals, who is at which step, and where people drop out. */
export namespace journeysAnalytics {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * POST /admin/collection/:collectionId/journeys.analytics/:journeyId/stats
     * Computes journey stats over a time window; outcome defaults to 'success'.
     * If `finalStepId` is provided, includes `currentlyActive` and `completed` fields.
     */
    export async function stats(journeyId: string, params: { collectionId: string } & JourneyStatsRequest
    ): Promise<JourneyStatsResponse> {
      checkArgs("journeysAnalytics.admin.stats(journeyId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys.analytics/${encodeURIComponent(journeyId)}/stats`
      return post<JourneyStatsResponse>(path, body)
    }

    /**
     * POST /admin/collection/:collectionId/journeys.analytics/:journeyId/steps/:stepId/recipients
     * Returns recipient IDs for a given journey step, a page at a time (`limit` and `cursor` in the
     * body). The time window is `from` / `to`.
     * For completed/pending, `interactionId` is required; outcome defaults to 'success'.
     *
     * @example
     * ```typescript
     * const query = { status: 'completed' as const, interactionId, idField: 'contactId' as const, limit: 1000 }
     * let page = await journeysAnalytics.admin.recipients({ ...query, collectionId: 'coll_123', journeyId, stepId })
     * page.items // contact ids
     * while (page.nextCursor) {
     *   page = await journeysAnalytics.admin.recipients({ collectionId: 'coll_123', journeyId, stepId, ...query, cursor: page.nextCursor })
     * }
     * ```
     */
    export async function recipients(params: { collectionId: string; journeyId: string; stepId: string } & JourneyStepRecipientsRequest
    ): Promise<ListResult<string>> {
      checkArgs("journeysAnalytics.admin.recipients({ collectionId, journeyId, stepId, … })", arguments, false)
      const { collectionId, journeyId, stepId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys.analytics/${encodeURIComponent(journeyId)}/steps/${encodeURIComponent(stepId)}/recipients`
      return post<ListResult<string>>(path, body)
    }

    /**
     * POST /admin/collection/:collectionId/journeys.analytics/:journeyId/funnel-report
     * Computes conversion, counts, and avg time across mapped steps in a period.
     */
    export async function funnelReport(journeyId: string, params: { collectionId: string } & JourneyFunnelReportRequest
    ): Promise<JourneyFunnelReportResponse> {
      checkArgs("journeysAnalytics.admin.funnelReport(journeyId, { collectionId, … })", arguments, true)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/journeys.analytics/${encodeURIComponent(journeyId)}/funnel-report`
      return post<JourneyFunnelReportResponse>(path, body)
    }
  }
}
