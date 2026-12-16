import { post } from "../http";
import { ClientErrorReport } from "../types";

/**
 * Report an error an app saw, into the platform's one error log (the same BigQuery error-events table the
 * server writes to). Best effort: never throws into the flow that failed.
 */
export namespace errors {

  /**
   * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
   * screens, server functions). They fail for anyone else.
   */
  export namespace admin {
    /**
     * Send an error your app caught to the platform's log. This is not how to read an error a call threw: for
     * that see `SmartlinksApiError`.
     */
    export async function report(event: ClientErrorReport): Promise<{ kept: boolean }> {
      try {
        return await post<{ kept: boolean }>(`/admin/log/error`, event)
      } catch {
        return { kept: false }
      }
    }
  }
}
