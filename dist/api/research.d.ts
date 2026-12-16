import type { ResearchFetchRequest, ResearchFetchResult } from "../types/research.js";
/**
 * Fetch a web page on the server and pull out its content or structured data, without going through the
 * assistant.
 */
export declare namespace research {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * Fetch + extract a web page: clean markdown, page metadata, and any schema.org
         * JSON-LD (filtered by `type` when given). Firecrawl-primary, cached per collection.
         * POST /admin/collection/:collectionId/research/fetch
         */
        function fetch(params: {
            collectionId: string;
        } & ResearchFetchRequest): Promise<ResearchFetchResult>;
    }
}
