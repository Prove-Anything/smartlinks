// src/api/research.ts
//
// Web research — the direct (deterministic, non-agent) fetch+extract capability.
// Apps that just want a page's content/structured data call this rather than the AI
// agent loop (e.g. the Recipes app fetching a recipe's schema.org JSON-LD from a URL).
//
// Endpoints: /admin/collection/:collectionId/research

import { checkArgs } from "../args"
import { post } from "../http"
import type { ResearchFetchRequest, ResearchFetchResult } from "../types/research"

/**
 * Fetch a web page on the server and pull out its content or structured data, without going through the
 * assistant.
 */
export namespace research {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * Fetch + extract a web page: clean markdown, page metadata, and any schema.org
     * JSON-LD (filtered by `type` when given). Firecrawl-primary, cached per collection.
     * POST /admin/collection/:collectionId/research/fetch
     */
    export async function fetch(params: { collectionId: string } & ResearchFetchRequest): Promise<ResearchFetchResult> {
      checkArgs("research.admin.fetch({ collectionId, … })", arguments, false)
      const { collectionId, ...body } = params
      const path = `/admin/collection/${encodeURIComponent(collectionId)}/research/fetch`
      return post<ResearchFetchResult>(path, body)
    }
  }
}
