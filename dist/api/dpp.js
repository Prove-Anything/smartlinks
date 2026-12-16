// src/api/dpp.ts
//
// EU Digital Product Passports (ESPR) hosted by SmartLinks, and registering them in the EU registry for the brand
// (docs/dpp.md).
//
// The EU registry only lets an organisation register its own passports, so each brand enrols itself (with its own
// qualified e-seal, on the EU's site) and adds a Service Account holding SmartLinks' public key. From then on
// SmartLinks registers for it:
//
// To try it all before the brand is verified with the EU: dpp.registry.admin.enrolPractice({ collectionId }), then use 'practice'
// wherever 'acc' appears below (the SmartLinks practice registry — never the EU).
//
//   1. dpp.registry.admin.makeKey('acc', { collectionId })        → show registry.publicPem to upload to the Service Account
//   2. dpp.registry.admin.set('acc', { collectionId, clientId, kid, orgIdentifier })
//   3. dpp.registry.admin.check('acc', { collectionId })          → signs in and reads the registry's product groups
//   4. dpp.passports.admin.upsert(...) / upsertMany(...)          → passports at their addresses (passport.url)
//   5. dpp.admin.register({ collectionId, env: 'acc', passportIds }) → the registry reads each one and registers it
//
// 'acc' is the EU test registry, 'prod' the live one. Each passport is served at its address: the public view to
// anyone, and the restricted views only to the EU registry for that brand.
//
// Endpoints: /admin/collection/:collectionId/dpp/…  and  /public/dpp/:collectionId/:passportId
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
import { checkArgs } from "../args.js";
import { request, post, put } from "../http.js";
import { listQuery } from "../list.js";
function enc(v) { return encodeURIComponent(v); }
const base = (collectionId) => `/admin/collection/${enc(collectionId)}/dpp`;
function query(q) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(q))
        if (v !== undefined && v !== null && v !== "")
            p.set(k, String(v));
    const s = p.toString();
    return s ? `?${s}` : "";
}
/**
 * Digital product passports: the passport for a product or item, the registry it is filed in, and the tasks
 * that keep it current.
 */
export var dpp;
(function (dpp) {
    /**
     * Read a passport as the public sees it, at its address (the EU JSON document), or an earlier version of it.
     * No sign-in needed. GET /public/dpp/:collectionId/:passportId
     */
    async function read(passportId, params) {
        checkArgs("dpp.read(passportId, { collectionId, … })", arguments, true);
        const { collectionId } = params, opts = __rest(params, ["collectionId"]);
        return request(`/public/dpp/${enc(collectionId)}/${enc(passportId)}${query({ version: opts.version })}`);
    }
    dpp.read = read;
    /** The brand's EU registry connection (one per environment). Managed by the collection's admins. */
    let registry;
    (function (registry) {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        let admin;
        (function (admin) {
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
            async function list(params) {
                checkArgs("dpp.registry.admin.list({ collectionId })", arguments, false);
                const { collectionId } = params;
                return request(`${base(collectionId)}/registry`);
            }
            admin.list = list;
            /** One environment. GET /dpp/registry/:env */
            async function get(env, params) {
                checkArgs("dpp.registry.admin.get(env, { collectionId })", arguments, true);
                const { collectionId } = params;
                const out = await request(`${base(collectionId)}/registry/${enc(env)}`);
                return out.registry;
            }
            admin.get = get;
            /**
             * Make (or replace) the key the brand's Service Account trusts. The private key stays on SmartLinks' servers;
             * show `publicPem` (or `publicJwk`) for the brand to add to its Service Account in the registry. Replacing the
             * key clears `kid` — the registry gives the new key its own. POST /dpp/registry/:env/key
             */
            async function makeKey(env, params) {
                checkArgs("dpp.registry.admin.makeKey(env, { collectionId, … })", arguments, true);
                const { collectionId } = params, opts = __rest(params, ["collectionId"]);
                const out = await post(`${base(collectionId)}/registry/${enc(env)}/key`, opts);
                return out.registry;
            }
            admin.makeKey = makeKey;
            /** Save the Service Account's Client ID and key ID, and the brand's Organisation ID, from the registry. PUT /dpp/registry/:env */
            async function set(env, params) {
                checkArgs("dpp.registry.admin.set(env, { collectionId, … })", arguments, true);
                const { collectionId } = params, input = __rest(params, ["collectionId"]);
                const out = await put(`${base(collectionId)}/registry/${enc(env)}`, input);
                return out.registry;
            }
            admin.set = set;
            /**
             * Connect the brand to the SmartLinks PRACTICE registry in one step — key, enrolment, Service Account and check —
             * to try publishing and registering before the brand is verified with the EU. Never the EU: label it as practice
             * wherever it's shown. POST /dpp/registry/practice/enrol
             */
            async function enrolPractice(params) {
                checkArgs("dpp.registry.admin.enrolPractice({ collectionId })", arguments, false);
                const { collectionId } = params;
                return post(`${base(collectionId)}/registry/practice/enrol`, {});
            }
            admin.enrolPractice = enrolPractice;
            /** Sign in to the registry and read its product groups — proves the connection works. POST /dpp/registry/:env/check */
            async function check(env, params) {
                checkArgs("dpp.registry.admin.check(env, { collectionId })", arguments, true);
                const { collectionId } = params;
                return post(`${base(collectionId)}/registry/${enc(env)}/check`, {});
            }
            admin.check = check;
        })(admin = registry.admin || (registry.admin = {}));
    })(registry = dpp.registry || (dpp.registry = {}));
    /** The collection's passports. */
    let passports;
    (function (passports) {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        let admin;
        (function (admin) {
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
            async function list(params) {
                checkArgs("dpp.passports.admin.list({ collectionId, … })", arguments, false);
                const { collectionId } = params, q = __rest(params, ["collectionId"]);
                return request(`${base(collectionId)}/passports${listQuery(q)}`);
            }
            admin.list = list;
            /** One passport, with `check` (what it's still missing) and its `url`. GET /dpp/passports/:id */
            async function get(passportId, params) {
                checkArgs("dpp.passports.admin.get(passportId, { collectionId })", arguments, true);
                const { collectionId } = params;
                const out = await request(`${base(collectionId)}/passports/${enc(passportId)}`);
                return out.passport;
            }
            admin.get = get;
            /** Make a passport. POST /dpp/passports */
            async function create(params) {
                checkArgs("dpp.passports.admin.create({ collectionId, … })", arguments, false);
                const { collectionId } = params, input = __rest(params, ["collectionId"]);
                const out = await post(`${base(collectionId)}/passports`, input);
                return out.passport;
            }
            admin.create = create;
            /**
             * Change a passport. `public` / `restricted` are merged into what's there unless `replace` is true. A change to
             * what it says makes a new version. PUT /dpp/passports/:id
             */
            async function update(passportId, params) {
                checkArgs("dpp.passports.admin.update(passportId, { collectionId, replace?, … })", arguments, true);
                const { collectionId, replace } = params, input = __rest(params, ["collectionId", "replace"]);
                return put(`${base(collectionId)}/passports/${enc(passportId)}${query({ replace: replace ? "true" : undefined })}`, input);
            }
            admin.update = update;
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
            async function upsert(params) {
                checkArgs("dpp.passports.admin.upsert({ collectionId, merge?, … })", arguments, false);
                const { collectionId, merge } = params, input = __rest(params, ["collectionId", "merge"]);
                return put(`${base(collectionId)}/passports/by-anchor${query({ replace: merge ? "false" : undefined })}`, input);
            }
            admin.upsert = upsert;
            /** `upsert` for up to 500 passports at once (e.g. one per battery); each answers on its own. POST /dpp/passports/bulk */
            async function upsertMany(params) {
                checkArgs("dpp.passports.admin.upsertMany({ collectionId, items, … })", arguments, false);
                const { collectionId, items } = params, opts = __rest(params, ["collectionId", "items"]);
                return post(`${base(collectionId)}/passports/bulk${query({ replace: opts.merge ? "false" : undefined })}`, { passports: items });
            }
            admin.upsertMany = upsertMany;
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
            async function versions(params) {
                checkArgs("dpp.passports.admin.versions({ collectionId, passportId, … })", arguments, false);
                const { collectionId, passportId } = params, options = __rest(params, ["collectionId", "passportId"]);
                return request(`${base(collectionId)}/passports/${enc(passportId)}/versions${listQuery(options)}`);
            }
            admin.versions = versions;
            /** No longer valid: stays at its address, marked invalid (the registry keeps its record). POST /dpp/passports/:id/withdraw */
            async function withdraw(passportId, params) {
                checkArgs("dpp.passports.admin.withdraw(passportId, { collectionId })", arguments, true);
                const { collectionId } = params;
                const out = await post(`${base(collectionId)}/passports/${enc(passportId)}/withdraw`, {});
                return out.passport;
            }
            admin.withdraw = withdraw;
            /** Valid again. POST /dpp/passports/:id/restore */
            async function restore(passportId, params) {
                checkArgs("dpp.passports.admin.restore(passportId, { collectionId })", arguments, true);
                const { collectionId } = params;
                const out = await post(`${base(collectionId)}/passports/${enc(passportId)}/restore`, {});
                return out.passport;
            }
            admin.restore = restore;
        })(admin = passports.admin || (passports.admin = {}));
    })(passports = dpp.passports || (dpp.passports = {}));
    /** Registry requests and their outcomes. */
    let tasks;
    (function (tasks) {
        /**
         * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
         * screens, server functions). They fail for anyone else.
         */
        let admin;
        (function (admin) {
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
            async function list(params) {
                checkArgs("dpp.tasks.admin.list({ collectionId, env, … })", arguments, false);
                const { collectionId, env } = params, options = __rest(params, ["collectionId", "env"]);
                return request(`${base(collectionId)}/registry/${enc(env)}/tasks${listQuery(options)}`);
            }
            admin.list = list;
            /** Ask the registry how a request went and record it on its passports. POST /dpp/registry/:env/tasks/:taskId/refresh */
            async function refresh(taskId, params) {
                checkArgs("dpp.tasks.admin.refresh(taskId, { collectionId, env })", arguments, true);
                const { collectionId, env } = params;
                const out = await post(`${base(collectionId)}/registry/${enc(env)}/tasks/${enc(taskId)}/refresh`, {});
                return out.task;
            }
            admin.refresh = refresh;
        })(admin = tasks.admin || (tasks.admin = {}));
    })(tasks = dpp.tasks || (dpp.tasks = {}));
    /**
     * The calls that need an admin sign-in: the business's own view and actions (Studio, an app's admin
     * screens, server functions). They fail for anyone else.
     */
    let admin;
    (function (admin) {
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
        async function groups(params) {
            checkArgs("dpp.admin.groups({ collectionId })", arguments, false);
            const { collectionId } = params;
            return request(`${base(collectionId)}/groups`);
        }
        admin.groups = groups;
        /**
         * Send passports to the EU registry. They're grouped by product group and sent up to 100 at a time; the registry
         * reads each one at its address. Passports still missing required fields, withdrawn or already registered come
         * back in `skipped`. With `wait: true` the call waits (up to ~45 s) and returns each passport's outcome; otherwise
         * follow up with `dpp.tasks.admin.refresh`. POST /dpp/registry/:env/register
         */
        async function register(params) {
            checkArgs("dpp.admin.register({ collectionId, env, passportIds, … })", arguments, false);
            const { collectionId, env, passportIds } = params, opts = __rest(params, ["collectionId", "env", "passportIds"]);
            return post(`${base(collectionId)}/registry/${enc(env)}/register`, { passportIds, wait: !!opts.wait });
        }
        admin.register = register;
    })(admin = dpp.admin || (dpp.admin = {}));
})(dpp || (dpp = {}));
