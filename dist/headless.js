// =============================================================================
// headless — validate an app's headless-provider declaration (manifest `data` + `headless`).
//
//   SL.headless.validate(manifest, { samples })  → { ok, errors, warnings, recipes, actions? }
//
// Pure (no network): the `smartlinks-headless` CLI and Forge both call it. `samples` are real items
// (each type's `data` zone JSON) — the check then reports fields the real data has but the
// declaration doesn't, and values that don't match their declared type.
// Spec: docs/headless-providers.md.
// =============================================================================
import { HEADLESS_CATEGORIES } from './types/headless.js';
const FIELD_TYPES = new Set([
    'string', 'text', 'richtext', 'markdown', 'number', 'boolean', 'date', 'datetime', 'enum', 'url',
    'image', 'file', 'ref', 'string[]', 'ref[]', 'json',
]);
const TEXT_TYPES = new Set(['string', 'text', 'richtext', 'markdown']);
const PLATFORM_REFS = new Set(['product', 'contact', 'proof']);
const SEO_HELPERS = new Set(['faqPage', 'product', 'article', 'breadcrumbs', 'organization', 'localBusiness', 'discussionForumPosting', 'qaPage']);
const ACTION_SIGN_IN = new Set(['required', 'optional', 'none']);
const STORAGE_KINDS = new Set(['record', 'case', 'thread', 'config']);
const SEMVER = /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;
/**
 * What a type's read calls return, and where one item's declared fields live — fixed by the storage
 * kind (see app-objects.md "Paginated List Responses"). Sites must read items from `response.items`.
 */
export function responseShape(type) {
    const s = type.storage;
    const first = Object.keys(type.fields || {})[0] || 'field';
    const paged = (name) => `list → { items: ${name}[], nextCursor: string | null, count: number }. The items are in response.items (not response.data / response.records); page with limit and cursor (the previous page's nextCursor) until nextCursor is null. get → one ${name}.`;
    switch (s && s.kind) {
        case 'record':
            return { returns: paged('AppRecord'), item: `Each record's declared fields are in record.data (e.g. record.data.${first}); record.id, record.productId, record.status, record.createdAt are top-level.` };
        case 'case':
            return { returns: paged('AppCase'), item: `Each case's declared fields are in case.data (e.g. case.data.${first}); id, status, category and dates are top-level.` };
        case 'thread':
            return { returns: paged('AppThread'), item: `Each thread's declared fields are in thread.data (e.g. thread.data.${first}); replies are in thread.replies.` };
        case 'config': {
            const key = s.key;
            return { returns: "The app's configuration object for the collection.", item: key ? `The items are in config.${key}; each item's fields are its declared fields.` : 'The declared fields are top-level properties of the config object.' };
        }
        default:
            return { returns: '(unknown storage)', item: '' };
    }
}
/** The standard SDK read calls for a type, from how it's stored. `appId` / `collectionId` are the caller's variables. */
export function standardRecipe(type) {
    const s = type.storage;
    switch (s && s.kind) {
        case 'record':
            return {
                list: `SL.app.records.list({ collectionId, appId, recordType: '${s.recordType}', limit: 50 })`,
                get: 'SL.app.records.get(recordId, { collectionId, appId })',
            };
        case 'case':
            return { list: 'SL.app.cases.list({ collectionId, appId, limit: 50 })', get: 'SL.app.cases.get(caseId, { collectionId, appId })' };
        case 'thread':
            return { list: 'SL.app.threads.list({ collectionId, appId, limit: 50 })', get: 'SL.app.threads.get(threadId, { collectionId, appId })' };
        case 'config':
            return { list: `SL.appConfiguration.getConfig({ collectionId, appId })${s.key ? `  // → config.${s.key}` : ''}` };
        default:
            return { list: '(unknown storage)' };
    }
}
const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
/**
 * How a site calls a declared action, and what comes back. The fixed part of the body goes last, so what a
 * visitor typed can't replace it. `input`, `appId` and `collectionId` are the caller's variables.
 */
export function actionRecipe(action) {
    const fixed = Object.entries(action.body || {}).map(([k, v]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${JSON.stringify(v)}`);
    const parts = [...(action.input ? ['...input'] : []), ...fixed];
    const body = parts.length ? `{ ${parts.join(', ')} }` : '{}';
    const codes = Object.keys(action.refusals || {});
    return {
        call: `SL.functions.call('${action.function}', { collectionId, appId, body: ${body} })`,
        returns: `{ ok: true, … } or { ok: false, code, … }${codes.length ? `; code is one of ${codes.join(', ')}` : ''}. Check ok before using the answer.`,
    };
}
const compareVersions = (a, b) => {
    const [x, y] = [a, b].map((v) => v.split(/[-+]/)[0].split('.').map(Number));
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};
/** The declared actions: each names a function a visitor's browser can call, and says what goes in, out and wrong. */
function checkActions(actions, manifest, err, warn) {
    const out = {};
    const defs = manifest.functions && manifest.functions.definitions;
    const functions = new Map((Array.isArray(defs) ? defs : []).filter((f) => f && f.name).map((f) => [f.name, f]));
    const version = manifest.data && manifest.data.schemaVersion;
    for (const [id, a] of Object.entries(actions)) {
        const at = `data.actions.${id}`;
        if (!/^[a-z][A-Za-z0-9-]*(\.[a-z][A-Za-z0-9-]*)+$/.test(id))
            err(at, 'action ids are the app, a dot and what it does (e.g. "warranty.makeClaim")');
        if (!isObject(a)) {
            err(at, 'an action is an object');
            continue;
        }
        if (typeof a.description !== 'string' || a.description.trim().length < 10)
            err(`${at}.description`, 'say what it does for the visitor, in a sentence');
        // The function: there, and callable from a visitor's page (functions.call POSTs to the public surface).
        const fn = functions.get(a.function);
        if (typeof a.function !== 'string' || !a.function)
            err(`${at}.function`, 'name the server function that does it');
        else if (!fn)
            err(`${at}.function`, `"${a.function}" isn't in functions.definitions`);
        else {
            if (!fn.trigger || fn.trigger.type !== 'http')
                err(`${at}.function`, `"${a.function}" must have an http trigger, so a page can call it`);
            else if (Array.isArray(fn.trigger.methods) && fn.trigger.methods.length && !fn.trigger.methods.includes('POST'))
                err(`${at}.function`, `"${a.function}" must accept POST, which functions.call uses`);
            if (fn.visibility !== 'public')
                err(`${at}.function`, `"${a.function}" must have visibility "public": a site's visitors aren't admins`);
        }
        if (a.body !== undefined && !isObject(a.body))
            err(`${at}.body`, 'the fixed part of the body is an object');
        for (const key of ['input', 'output']) {
            const schema = a[key];
            if (schema === undefined)
                continue;
            if (!isObject(schema))
                err(`${at}.${key}`, 'must be a JSON Schema object');
            else if (schema.type !== 'object')
                err(`${at}.${key}.type`, `a JSON Schema with type "object": ${key === 'input' ? 'the input is sent as fields of the body' : 'the answer is an object'}`);
            else if (schema.properties !== undefined && !isObject(schema.properties))
                err(`${at}.${key}.properties`, 'must be an object of fields');
        }
        if (a.output === undefined)
            warn(`${at}.output`, 'no output schema: a site can only rely on what is declared');
        if (isObject(a.body) && isObject(a.input) && isObject(a.input.properties)) {
            for (const k of Object.keys(a.body))
                if (k in a.input.properties)
                    warn(`${at}.input.properties.${k}`, `"${k}" is fixed by body, so a site can't set it`);
        }
        if (!ACTION_SIGN_IN.has(a.signIn))
            err(`${at}.signIn`, 'say if the visitor must be signed in: required, optional or none');
        if (a.refusals === undefined)
            warn(`${at}.refusals`, 'list each code a page must handle when ok is false, and what to do about it');
        else if (!isObject(a.refusals))
            err(`${at}.refusals`, 'an object of { code: what a page should do }');
        else
            for (const [code, what] of Object.entries(a.refusals)) {
                if (typeof what !== 'string' || !what.trim())
                    err(`${at}.refusals.${code}`, 'say what a page should do when this comes back');
            }
        if (a.since !== undefined) {
            if (typeof a.since !== 'string' || !SEMVER.test(a.since))
                err(`${at}.since`, 'the schemaVersion that added it, e.g. "1.1.0"');
            else if (version && SEMVER.test(version) && compareVersions(a.since, version) > 0)
                warn(`${at}.since`, `later than data.schemaVersion (${version}): adding an action is a minor bump`);
        }
        if (typeof a.function === 'string' && a.function)
            out[id] = actionRecipe(a);
    }
    return out;
}
function isPlaceholder(v) {
    return typeof v === 'string' && /lorem ipsum|^(todo|tbd|example|test|foo|bar)$/i.test(v.trim());
}
/** Does a value fit a declared field? Returns a reason when it doesn't. */
function mismatch(field, value) {
    if (value === null || value === undefined)
        return null;
    const t = field.type;
    const isLocalizedObject = field.localized && typeof value === 'object' && !Array.isArray(value) &&
        Object.values(value).every((x) => typeof x === 'string');
    switch (t) {
        case 'string':
        case 'text':
        case 'richtext':
        case 'markdown':
            return typeof value === 'string' || isLocalizedObject ? null : `expected ${t} (a string${field.localized ? ' or { lang: string }' : ''})`;
        case 'url':
            return typeof value === 'string' ? null : 'expected a URL string';
        case 'number':
            return typeof value === 'number' && Number.isFinite(value) ? null : 'expected a number';
        case 'boolean':
            return typeof value === 'boolean' ? null : 'expected true/false';
        case 'date':
            return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? null : 'expected an ISO date (YYYY-MM-DD)';
        case 'datetime':
            return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? null : 'expected an ISO date-time';
        case 'enum':
            // A value list's values are the admin's, so an example can only be checked for being a code.
            if (field.list && !field.options)
                return typeof value === 'string' && value ? null : 'expected a value code (a string)';
            return (field.options || []).includes(value) ? null : `expected one of ${(field.options || []).join(', ')}`;
        case 'image':
        case 'file':
            return typeof value === 'string' || (typeof value === 'object' && !Array.isArray(value) && typeof value.url === 'string')
                ? null : `expected a URL string or { url }`;
        case 'ref':
            return typeof value === 'string' ? null : 'expected an id string';
        case 'string[]':
        case 'ref[]':
            return Array.isArray(value) && value.every((x) => typeof x === 'string') ? null : 'expected an array of strings';
        default:
            return null;
    }
}
function checkItems(label, typeId, type, items, out) {
    const fields = type.fields || {};
    const undeclared = new Map();
    items.forEach((item, i) => {
        const at = `data.types.${typeId}.${label === 'example' ? 'examples' : 'realData'}[${i}]`;
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
            out.errors.push({ path: at, message: `${label} must be an object (the item's data JSON)` });
            return;
        }
        for (const [key, field] of Object.entries(fields)) {
            if ((field.zone || 'data') !== 'data')
                continue; // examples / samples are the data zone
            const value = item[key];
            if (field.required && (value === undefined || value === null || value === '')) {
                ;
                (label === 'example' ? out.errors : out.warnings).push({ path: `${at}.${key}`, message: `required field "${key}" is missing` });
                continue;
            }
            const why = mismatch(field, value);
            if (why)
                (label === 'example' ? out.errors : out.warnings).push({ path: `${at}.${key}`, message: `"${key}": ${why}` });
            if (label === 'example' && isPlaceholder(value))
                out.warnings.push({ path: `${at}.${key}`, message: 'looks like placeholder text — use realistic content' });
        }
        for (const key of Object.keys(item))
            if (!(key in fields))
                undeclared.set(key, (undeclared.get(key) || 0) + 1);
    });
    for (const [key, n] of undeclared) {
        out.warnings.push({
            path: `data.types.${typeId}.fields`,
            message: label === 'example'
                ? `example uses "${key}", which isn't a declared field`
                : `real data has "${key}" (in ${n} of ${items.length} items) but it isn't declared — declare it, or confirm it's internal`,
        });
    }
}
/** Validate a manifest's `data` (types and actions) + `headless` blocks. */
export function validate(manifest, opts = {}) {
    const errors = [];
    const warnings = [];
    const recipes = {};
    let actions;
    const err = (path, message) => errors.push({ path, message });
    const warn = (path, message) => warnings.push({ path, message });
    const data = manifest && manifest.data;
    const headless = manifest && manifest.headless;
    // ---- data
    if (!data) {
        err('data', headless ? 'a headless app needs a `data` block declaring its types' : 'no `data` block');
    }
    else {
        if (!data.schemaVersion || !SEMVER.test(data.schemaVersion))
            err('data.schemaVersion', 'set a semver, e.g. "1.0.0"');
        const types = data.types || {};
        const declared = data.actions;
        const hasActions = isObject(declared) && Object.keys(declared).length > 0;
        if (declared !== undefined && declared !== null && !isObject(declared))
            err('data.actions', 'an object of actions by id');
        // Actions on their own are fine: claims are private, so such an app has no content to declare.
        if (!Object.keys(types).length && !hasActions)
            err('data.types', 'declare at least one type');
        const typeIds = new Set(Object.keys(types));
        for (const [typeId, type] of Object.entries(types)) {
            const at = `data.types.${typeId}`;
            if (!/^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)*$/.test(typeId))
                err(at, 'type ids are lowercase, dot-separated (e.g. "faq.item")');
            if (!type.description || type.description.trim().length < 10)
                err(`${at}.description`, 'say what one item is, in a sentence');
            const kind = type.storage && type.storage.kind;
            if (!STORAGE_KINDS.has(kind))
                err(`${at}.storage`, 'storage.kind must be record, case, thread or config');
            if (kind === 'record' && !type.storage.recordType)
                err(`${at}.storage.recordType`, 'record storage needs the recordType the app writes');
            if (type.visibility && !['public', 'owner', 'admin'].includes(type.visibility))
                err(`${at}.visibility`, 'public, owner or admin');
            const fields = type.fields || {};
            if (!Object.keys(fields).length)
                err(`${at}.fields`, 'declare the fields');
            for (const [key, f] of Object.entries(fields)) {
                const fat = `${at}.fields.${key}`;
                if (!f || !FIELD_TYPES.has(f.type)) {
                    err(fat, `unknown type "${f && f.type}" (one of ${[...FIELD_TYPES].join(', ')})`);
                    continue;
                }
                if (f.type === 'enum') {
                    if (f.list && f.options)
                        err(fat, 'an enum has options (fixed) or a list (edited by the admin), not both');
                    else if (f.list) {
                        if (!(data.lists && data.lists[f.list]))
                            err(fat, `"${f.list}" isn't a list in data.lists`);
                    }
                    else if (!(f.options && f.options.length))
                        err(fat, 'an enum needs options, or a list the admin edits');
                }
                if ((f.type === 'ref' || f.type === 'ref[]') && !(f.to && (typeIds.has(f.to) || PLATFORM_REFS.has(f.to)))) {
                    err(fat, `"to" must name a declared type or product/contact/proof`);
                }
                if (f.localized && !TEXT_TYPES.has(f.type))
                    warn(fat, 'only text fields can be localized');
                if (f.public && f.zone && f.zone !== 'data')
                    err(fat, `a ${f.zone}-zone field can't be public — only the data zone is readable publicly`);
            }
            for (const k of ['label', 'sublabel', 'activeField', 'orderField']) {
                const name = type[k];
                if (name !== undefined && !(typeof name === 'string' && name in fields))
                    err(`${at}.${k}`, `"${name}" isn't a field`);
            }
            if (type.activeField && fields[type.activeField] && fields[type.activeField].type !== 'boolean')
                err(`${at}.activeField`, 'must name a boolean field');
            if (type.orderField && fields[type.orderField] && fields[type.orderField].type !== 'number')
                err(`${at}.orderField`, 'must name a number field');
            for (const k of (type.listing && type.listing.sort) || [])
                if (!(k.replace(/^-/, '') in fields))
                    err(`${at}.listing.sort`, `"${k}" isn't a field`);
            for (const k of (type.listing && type.listing.filters) || [])
                if (!(k in fields))
                    err(`${at}.listing.filters`, `"${k}" isn't a field`);
            if (type.examples)
                checkItems('example', typeId, type, type.examples, { errors, warnings });
            const samples = opts.samples && opts.samples[typeId];
            if (samples && samples.length)
                checkItems('real item', typeId, type, samples, { errors, warnings });
            const std = standardRecipe(type);
            const get = (type.read && type.read.get) || std.get;
            recipes[typeId] = Object.assign(Object.assign({ list: (type.read && type.read.list) || std.list }, (get ? { get } : {})), responseShape(type));
        }
        for (const [listId, list] of Object.entries(data.lists || {})) {
            const at = `data.lists.${listId}`;
            if (!/^[a-z][a-z0-9-]{0,63}$/.test(listId))
                err(at, 'list ids are lowercase letters, digits and dashes (e.g. "hold-reasons")');
            if (!list || !list.label)
                err(`${at}.label`, 'say what the list is, e.g. "Hold reasons"');
            const codes = new Set();
            for (const [i, v] of ((list && list.values) || []).entries()) {
                if (!v || typeof v.code !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(v.code))
                    err(`${at}.values[${i}]`, 'each value needs a code: letters, digits, dots, dashes');
                else if (codes.has(v.code))
                    err(`${at}.values[${i}]`, `"${v.code}" is in the list twice`);
                else
                    codes.add(v.code);
            }
        }
    }
    if (data && isObject(data.actions) && Object.keys(data.actions).length) {
        actions = checkActions(data.actions, manifest, err, warn);
    }
    // ---- headless
    if (headless) {
        if (!headless.purpose || headless.purpose.trim().length < 40) {
            err('headless.purpose', 'explain what content this holds and when a site should use it (a few sentences)');
        }
        const cats = headless.categories || [];
        if (!cats.length)
            err('headless.categories', `pick at least one: ${HEADLESS_CATEGORIES.join(', ')}`);
        for (const c of cats)
            if (!HEADLESS_CATEGORIES.includes(c))
                err('headless.categories', `"${c}" isn't a category (${HEADLESS_CATEGORIES.join(', ')})`);
        if (!headless.editedIn || !headless.editedIn.label)
            err('headless.editedIn.label', 'say where the business edits this content (the app admin screen)');
        for (const s of (headless.render && headless.render.seo) || [])
            if (!SEO_HELPERS.has(s))
                err('headless.render.seo', `"${s}" isn't an SEO helper (${[...SEO_HELPERS].join(', ')})`);
        const types = (data && data.types) || {};
        const primary = headless.primaryTypes || [];
        if (!primary.length)
            err('headless.primaryTypes', 'name the type(s) a site renders');
        for (const id of primary) {
            const type = types[id];
            if (!type) {
                err('headless.primaryTypes', `"${id}" isn't a declared type`);
                continue;
            }
            if (type.visibility === 'admin')
                err(`data.types.${id}.visibility`, 'a primary type must be readable by visitors (visibility public)');
            const publicFields = Object.entries(type.fields || {}).filter(([, f]) => f.public);
            if (!publicFields.length)
                err(`data.types.${id}.fields`, 'mark the fields a visitor may read with "public": true');
            if (!type.examples || !type.examples.length)
                err(`data.types.${id}.examples`, 'add at least one realistic example item');
            if (!type.read)
                warn(`data.types.${id}.read`, 'no read recipe — the standard one for its storage is used (see recipes)');
        }
        if (!(headless.render && headless.render.guidance))
            warn('headless.render.guidance', 'add a line on how a site should present this content');
    }
    return Object.assign({ ok: errors.length === 0, errors, warnings, recipes }, (actions ? { actions } : {}));
}
