import { post } from "../http.js";
/**
 * Report an error an app saw, into the platform's one error log (the same BigQuery error-events table the
 * server writes to). Best effort: never throws into the flow that failed.
 */
export var errors;
(function (errors) {
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
        /**
         * Send an error your app caught to the platform's log. This is not how to read an error a call threw: for
         * that see `SmartlinksApiError`.
         */
        async function report(event) {
            try {
                return await post(`/admin/log/error`, event);
            }
            catch (_a) {
                return { kept: false };
            }
        }
        admin.report = report;
    })(admin = errors.admin || (errors.admin = {}));
})(errors || (errors = {}));
