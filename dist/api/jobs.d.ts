import type { ListJobsQuery, Job, EnqueueAsyncJobRequest, EnqueueAsyncJobResponse } from "../types/jobs.js";
import type { ListResult } from "../types/list.js";
/** Background jobs: start one, follow it, and list a collection's jobs. */
export declare namespace jobs {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * List visible jobs for a collection, newest first.
         * GET /admin/collection/:collectionId/jobs
         *
         * @example
         * ```typescript
         * let page = await jobs.admin.list({ collectionId: 'coll_123', state: 'errored', limit: 50 })
         * while (page.nextCursor) page = await jobs.admin.list({ collectionId: 'coll_123', state: 'errored', limit: 50, cursor: page.nextCursor })
         * ```
         */
        function list(params: {
            collectionId: string;
        } & ListJobsQuery): Promise<ListResult<Job>>;
        /**
         * Get a single job
         * GET /admin/collection/:collectionId/jobs/:jobId
         */
        function get(jobId: string, params: {
            collectionId: string;
        }): Promise<Job>;
        /**
         * Start a background job for a collection.
         * POST /admin/collection/:collectionId/async/jobs (202)
         */
        function enqueue(named: {
            collectionId: string;
        } & EnqueueAsyncJobRequest): Promise<EnqueueAsyncJobResponse>;
        /**
         * How a job you started is getting on (may answer 404 once it has finished and been cleared away).
         * GET /admin/collection/:collectionId/async/jobs/:jobId
         */
        function status(jobId: string, params: {
            collectionId: string;
        }): Promise<Job>;
    }
}
