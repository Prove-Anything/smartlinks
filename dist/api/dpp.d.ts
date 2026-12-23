import type { DppEnvironment, DppRegistry, SetDppRegistryInput, DppRegistryCheckResult, DppGroup, DppPassport, DppPassportInput, DppPassportUpsertInput, DppPassportSaveResult, DppPassportUpsertResult, DppPassportBulkResult, DppPassportVersion, DppPassportListOptions, DppRegisterResult, DppTask, DppTaskRefreshResult, DppDocument } from "../types/dpp.js";
import type { ListResult, ListOptions } from "../types/list.js";
/**
 * Digital product passports: the passport for a product or item, the registry it is filed in, and the tasks
 * that keep it current.
 */
export declare namespace dpp {
    /**
     * Read a passport as the public sees it, at its address (the EU JSON document), or an earlier version of it.
     * No sign-in needed. GET /public/dpp/:collectionId/:passportId
     */
    function read(passportId: string, params: {
        collectionId: string;
    } & {
        version?: number;
    }): Promise<DppDocument>;
    /** The brand's EU registry connection (one per environment). Managed by the collection's admins. */
    namespace registry {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /**
             * Both environments, each with `nextStep` (what's left to connect). A fixed set: always all of them
             * in one answer (`nextCursor` is always null), so it takes no `limit` or `cursor`. GET /dpp/registry
             *
             * @example
             * ```typescript
             * const { items } = await dpp.registry.admin.list({ collectionId })
             * const acc = items.find(r => r.environment === 'acc')
             * ```
             */
            function list(params: {
                collectionId: string;
            }): Promise<ListResult<DppRegistry>>;
            /** One environment. GET /dpp/registry/:env */
            function get(env: DppEnvironment, params: {
                collectionId: string;
            }): Promise<DppRegistry>;
            /**
             * Make (or replace) the key the brand's Service Account trusts. The private key stays on SmartLinks' servers;
             * show `publicPem` (or `publicJwk`) for the brand to add to its Service Account in the registry. Replacing the
             * key clears `kid` — the registry gives the new key its own. POST /dpp/registry/:env/key
             */
            function makeKey(env: DppEnvironment, params: {
                collectionId: string;
            } & ({
                alg?: "ES256" | "ES384" | "ES512";
            })): Promise<DppRegistry>;
            /** Save the Service Account's Client ID and key ID, and the brand's Organisation ID, from the registry. PUT /dpp/registry/:env */
            function set(env: DppEnvironment, params: {
                collectionId: string;
            } & SetDppRegistryInput): Promise<DppRegistry>;
            /**
             * Connect the brand to the SmartLinks PRACTICE registry in one step — key, enrolment, Service Account and check —
             * to try publishing and registering before the brand is verified with the EU. Never the EU: label it as practice
             * wherever it's shown. POST /dpp/registry/practice/enrol
             */
            function enrolPractice(params: {
                collectionId: string;
            }): Promise<DppRegistryCheckResult>;
            /** Sign in to the registry and read its product groups — proves the connection works. POST /dpp/registry/:env/check */
            function check(env: DppEnvironment, params: {
                collectionId: string;
            }): Promise<DppRegistryCheckResult>;
        }
    }
    /** The collection's passports. */
    namespace passports {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /**
             * The collection's passports, a page at a time: all of them, or those of one product, batch or item,
             * or with one status. GET /dpp/passports
             *
             * @example
             * ```typescript
             * let page = await dpp.passports.admin.list({ collectionId, productId, status: 'active', limit: 100 })
             * page.items // DppPassport[]
             * while (page.nextCursor) {
             *   page = await dpp.passports.admin.list({ collectionId, productId, status: 'active', limit: 100, cursor: page.nextCursor })
             * }
             * ```
             */
            function list(params: {
                collectionId: string;
            } & DppPassportListOptions): Promise<ListResult<DppPassport>>;
            /** One passport, with `check` (what it's still missing) and its `url`. GET /dpp/passports/:id */
            function get(passportId: string, params: {
                collectionId: string;
            }): Promise<DppPassport>;
            /** Make a passport. POST /dpp/passports */
            function create(params: {
                collectionId: string;
            } & (DppPassportInput & {
                productGroup: string;
            })): Promise<DppPassport>;
            /**
             * Change a passport. `public` / `restricted` are merged into what's there unless `replace` is true. A change to
             * what it says makes a new version. PUT /dpp/passports/:id
             */
            function update(passportId: string, params: {
                collectionId: string;
                replace?: boolean;
            } & DppPassportInput): Promise<DppPassportSaveResult>;
            /**
             * Publish the passport for a product, batch or item (`productId` / `batchId` / `proofId`) at a granularity:
             * updates the one already there or makes it. The fields replace what's there (pass `merge: true` to merge).
             * Saving the same content again changes nothing. PUT /dpp/passports/by-anchor
             *
             * @example
             * ```typescript
             * const { passport } = await dpp.passports.admin.upsert({
             *   collectionId, productId, productGroup: 'BATTERIES', productSubGroup: 'EV', granularity: 'model',
             *   public: { batteryChemistry: [...], manufacturerIdentification: {...} },
             *   restricted: { dismantlingInformation: [...] },
             * })
             * if (!passport.check.ready) console.log('Still missing', passport.check.missing)
             * ```
             */
            function upsert(params: {
                collectionId: string;
                merge?: boolean;
            } & DppPassportUpsertInput): Promise<DppPassportUpsertResult>;
            /** `upsert` for up to 500 passports at once (e.g. one per battery); each answers on its own. POST /dpp/passports/bulk */
            function upsertMany(params: {
                collectionId: string;
                items: DppPassportUpsertInput[];
            } & {
                merge?: boolean;
            }): Promise<DppPassportBulkResult>;
            /**
             * Its versions, newest first, a page at a time (`limit` and `cursor`; 50 unless you say otherwise).
             * Read one with `dpp.read(passportId, { collectionId, version })`. GET /dpp/passports/:id/versions
             *
             * @example
             * ```typescript
             * let page = await dpp.passports.admin.versions({ collectionId, passportId, limit: 20 })
             * const latest = page.items[0].version
             * while (page.nextCursor) {
             *   page = await dpp.passports.admin.versions({ collectionId, passportId, limit: 20, cursor: page.nextCursor })
             * }
             * ```
             */
            function versions(params: {
                collectionId: string;
                passportId: string;
            } & ListOptions): Promise<ListResult<DppPassportVersion>>;
            /** No longer valid: stays at its address, marked invalid (the registry keeps its record). POST /dpp/passports/:id/withdraw */
            function withdraw(passportId: string, params: {
                collectionId: string;
            }): Promise<DppPassport>;
            /** Valid again. POST /dpp/passports/:id/restore */
            function restore(passportId: string, params: {
                collectionId: string;
            }): Promise<DppPassport>;
        }
    }
    /** Registry requests and their outcomes. */
    namespace tasks {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        namespace admin {
            /**
             * Requests sent to one environment, newest first, a page at a time (`limit` and `cursor`; 50 unless
             * you say otherwise). GET /dpp/registry/:env/tasks
             *
             * @example
             * ```typescript
             * let page = await dpp.tasks.admin.list({ collectionId, env: 'acc', limit: 20 })
             * while (page.nextCursor) {
             *   page = await dpp.tasks.admin.list({ collectionId, env: 'acc', limit: 20, cursor: page.nextCursor })
             * }
             * ```
             */
            function list(params: {
                collectionId: string;
                env: DppEnvironment;
            } & ListOptions): Promise<ListResult<DppTask>>;
            /** Ask the registry how a request went and record it on its passports. POST /dpp/registry/:env/tasks/:taskId/refresh */
            function refresh(taskId: string, params: {
                collectionId: string;
                env: DppEnvironment;
            }): Promise<DppTaskRefreshResult>;
        }
    }
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    namespace admin {
        /**
         * What passports can be made: product groups, their kinds, and each view's fields and required fields.
         * A fixed set: always all of them in one answer (`nextCursor` is always null), so it takes no `limit`
         * or `cursor`. GET /dpp/groups
         *
         * @example
         * ```typescript
         * const { items } = await dpp.admin.groups({ collectionId })
         * items.map(g => g.productGroup) // ["BATTERIES", …]
         * ```
         */
        function groups(params: {
            collectionId: string;
        }): Promise<ListResult<DppGroup>>;
        /**
         * Send passports to the EU registry. They're grouped by product group and sent up to 100 at a time; the registry
         * reads each one at its address. Passports still missing required fields, withdrawn or already registered come
         * back in `skipped`. With `wait: true` the call waits (up to ~45 s) and returns each passport's outcome; otherwise
         * follow up with `dpp.tasks.admin.refresh`. POST /dpp/registry/:env/register
         */
        function register(params: {
            collectionId: string;
            env: DppEnvironment;
            passportIds: string[];
        } & {
            wait?: boolean;
        }): Promise<DppRegisterResult>;
    }
}
