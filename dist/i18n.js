// src/i18n.ts
//
// An app's own words, in the person's language: buttons, labels, messages. (Translating CONTENT —
// product names, page text — is `translations.resolve`; this is the app's fixed strings.)
//
// How it fits together (prove docs/design/multi-language.md 8a):
//   - The app keeps its English as keys in `public/i18n/en.json`, so the build ships it at
//     `<bundle>/i18n/en.json`. That is the app's only translation job.
//   - When the app is published, the platform translates the English into the admin languages it
//     supports and adds `<bundle>/i18n/<lang>.json` (e.g. zh-Hans.json). An app may ship its own
//     `<lang>.json` too: its keys win, the platform fills the gaps.
//   - At run time the host says which language: `?lang=` (Studio passes the person's Studio
//     language), later changes arrive live as `smartlinks:root-state` messages. A key missing in
//     that language shows its English. Nothing ever shows a raw key unless English lacks it too.
//
// Framework-free. In React, re-render on a language change with useSyncExternalStore:
//
//   import { i18n } from '@proveanything/smartlinks'
//   await i18n.init()                                   // once, before first render
//   export function useT() {
//     useSyncExternalStore(i18n.subscribe, i18n.snapshot)
//     return i18n.t
//   }
//   const t = useT();  t('contacts.add')  t('contacts.count', { count: 3 })
//
// An app mounted INSIDE another app's page (a container or widget in Portal, a panel in Studio) shares
// that page's SDK, so `i18n.t` there reads the HOST's words, fetched from beside the host's page. Such an
// app keeps its own words with `i18n.forApp` instead: its own catalogs, fetched from its own bundle,
// following the page's language. See forApp below.
//
// Catalog format (the same shape i18next uses, so files move between tools):
//   { "contacts": { "add": "Add contact", "count_one": "{{count}} contact", "count_other": "{{count}} contacts" } }
//   Nested keys are read with dots. `{{name}}` is replaced from the values. With `count`, the plural
//   form for the language is picked (`_one`, `_other`, …; Chinese has only `_other`).
import { readContext } from './context.js';
import { formatMinor } from './utils/money.js';
import { visitorLocale } from './utils/visitorLocale.js';
let source = 'en';
let current = 'en';
let base = null;
const loaded = new Map();
const supplied = new Map();
const listeners = new Set();
let version = 0;
let listening = false;
function emit() {
    version++;
    listeners.forEach((fn) => {
        try {
            fn();
        }
        catch ( /* a listener's own problem */_a) { /* a listener's own problem */ }
    });
}
function bundleBase() {
    if (base)
        return base;
    try {
        // The page's own folder: an app served at .../apps/<id>/<channel>/admin.html#/... finds i18n/ beside it.
        return new URL('i18n/', document.baseURI).toString();
    }
    catch (_a) {
        return 'i18n/';
    }
}
/** Languages written right to left (Arabic, Hebrew, Persian, Urdu, Pashto, Yiddish, Dhivehi, Kurdish (Sorani), Sindhi, Uyghur). */
const RTL = /^(ar|he|iw|fa|ur|ps|yi|dv|ckb|sd|ug)(-|$)/i;
/**
 * The text direction for a language: 'rtl' for Arabic, Hebrew, Persian, Urdu and the like, else 'ltr'.
 * Set it on the page (`document.documentElement.dir`) so the layout mirrors; Tailwind's start/end
 * classes (ms-, pe-, text-start, ...) then follow by themselves.
 */
export function textDirection(code) {
    return code && RTL.test(String(code).trim()) ? 'rtl' : 'ltr';
}
/** The language the host asked for, in a normal form ('zh-hans' -> 'zh-Hans', 'FR' -> 'fr'). */
export function normalizeLanguage(code) {
    if (!code || typeof code !== 'string')
        return null;
    const m = /^([a-z]{2,3})(?:[-_]([a-z]{4}))?(?:[-_]([a-z]{2}|\d{3}))?$/i.exec(code.trim());
    if (!m)
        return null;
    const [, lang, script, region] = m;
    return [lang.toLowerCase(), script && script[0].toUpperCase() + script.slice(1).toLowerCase(), region && region.toUpperCase()]
        .filter(Boolean)
        .join('-');
}
/**
 * The file a language is served as. Chinese is kept by script: zh-CN / zh-SG / bare zh read
 * zh-Hans, zh-TW / zh-HK / zh-MO read zh-Hant. A region otherwise falls back to its language
 * (fr-CA -> fr) when there is no file for the region.
 */
function candidates(lang) {
    const out = [lang];
    const [l, second] = lang.split('-');
    if (l === 'zh') {
        const traditional = /^(Hant|TW|HK|MO)$/i.test(second || '');
        out.push(traditional ? 'zh-Hant' : 'zh-Hans');
    }
    if (second && l !== 'zh')
        out.push(l);
    return Array.from(new Set(out));
}
/**
 * Which language to start in: what the host passed, else the page's, else the browser's when the site
 * has turned that language on (`approved`), else the source. A language the business hasn't chosen is
 * never picked from the browser alone.
 */
export function detectLanguage(approved) {
    try {
        const fromHost = normalizeLanguage(readContext().lang);
        if (fromHost)
            return fromHost;
        const root = typeof document !== 'undefined' ? document.documentElement : undefined;
        if (root && typeof root.getAttribute === 'function') {
            const fromPage = normalizeLanguage(root.getAttribute('lang'));
            if (fromPage)
                return fromPage;
        }
        if (approved && approved.length && typeof navigator !== 'undefined') {
            const fromBrowser = normalizeLanguage(navigator.language);
            const match = fromBrowser && pickApproved(fromBrowser, approved);
            if (match)
                return match;
        }
    }
    catch ( /* not in a browser */_a) { /* not in a browser */ }
    return source;
}
/** The approved language `lang` stands for: exact, else the same base language ("fr-CA" -> "fr"). */
function pickApproved(lang, approved) {
    const list = approved.map((l) => normalizeLanguage(l)).filter((l) => !!l);
    const exact = list.find((l) => l.toLowerCase() === lang.toLowerCase());
    if (exact)
        return exact;
    const base = lang.toLowerCase().split('-')[0];
    return list.find((l) => l.toLowerCase().split('-')[0] === base) || null;
}
/** Mark the page with the language in use (screen readers, fonts), where there is a page. */
function setPageLanguage(lang) {
    try {
        const root = typeof document !== 'undefined' ? document.documentElement : undefined;
        if (root && typeof root.setAttribute === 'function')
            root.setAttribute('lang', lang);
    }
    catch ( /* not a browser page */_a) { /* not a browser page */ }
}
async function fetchCatalog(lang) {
    if (supplied.has(lang))
        return supplied.get(lang);
    if (loaded.has(lang))
        return loaded.get(lang);
    for (const name of candidates(lang)) {
        if (supplied.has(name))
            return supplied.get(name);
        try {
            const res = await fetch(`${bundleBase()}${name}.json`, { cache: 'default' });
            if (!res.ok)
                continue;
            const type = res.headers.get('content-type') || '';
            // A host that answers every path with its index page isn't a catalog.
            if (type && !type.includes('json'))
                continue;
            const data = (await res.json());
            if (data && typeof data === 'object') {
                loaded.set(lang, data);
                return data;
            }
        }
        catch ( /* not there, or offline: fall back */_a) { /* not there, or offline: fall back */ }
    }
    return null;
}
function listen() {
    if (listening || typeof window === 'undefined')
        return;
    listening = true;
    // The host says the language changed (Studio, the portal): same message theme-boot.js reads.
    window.addEventListener('message', (e) => {
        const d = e && e.data;
        if (!d || typeof d !== 'object')
            return;
        if ((d.type === 'smartlinks:root-state' || d.type === 'smartlinks:language') && typeof d.lang === 'string') {
            void setLanguage(d.lang);
        }
    });
}
/**
 * Load the source catalog and the current language's. Call once before the first render; safe to
 * call again. Never throws: with nothing found, `t` returns the keys' English or the keys.
 */
export async function init(options = {}) {
    source = normalizeLanguage(options.sourceLanguage) || 'en';
    if (options.baseUrl)
        base = options.baseUrl.endsWith('/') ? options.baseUrl : `${options.baseUrl}/`;
    if (options.catalogs)
        for (const [lang, cat] of Object.entries(options.catalogs)) {
            const key = normalizeLanguage(lang) || lang;
            supplied.set(key, cat);
        }
    current = normalizeLanguage(options.language) || detectLanguage(options.languages);
    listen();
    await Promise.all([
        fetchCatalog(source),
        current === source ? null : fetchCatalog(current),
        ...Array.from(appSets, (set) => fetchAppCatalog(set, current)),
    ]);
    setPageLanguage(current);
    emit();
}
/** Switch language (loads its catalog first, so the switch happens in one step). */
export async function setLanguage(lang) {
    const next = normalizeLanguage(lang);
    if (!next || next === current)
        return;
    // The page's words and every app's own (forApp), so the whole page switches in one step.
    await Promise.all([fetchCatalog(next), ...Array.from(appSets, (set) => fetchAppCatalog(set, next))]);
    current = next;
    setPageLanguage(current);
    emit();
}
/** The language in use. */
export function language() {
    return current;
}
function lookup(cat, key) {
    if (!cat)
        return undefined;
    if (typeof cat[key] === 'string')
        return cat[key]; // flat keys with dots also work
    let node = cat;
    for (const part of key.split('.')) {
        if (!node || typeof node !== 'object')
            return undefined;
        node = node[part];
    }
    return typeof node === 'string' ? node : undefined;
}
function pluralCategory(lang, count) {
    try {
        const PR = Intl.PluralRules;
        if (PR)
            return new PR(lang).select(count);
    }
    catch ( /* unknown locale */_a) { /* unknown locale */ }
    return count === 1 ? 'one' : 'other';
}
/** The catalog for a language: supplied or fetched, trying its fallbacks (zh-CN -> zh-Hans, fr-CA -> fr). */
function catalogFor(lang) {
    for (const name of candidates(lang)) {
        const cat = supplied.get(name) || loaded.get(name);
        if (cat)
            return cat;
    }
    return loaded.get(lang);
}
function find(lang, key, count) {
    var _a;
    const cat = catalogFor(lang);
    if (typeof count === 'number') {
        const form = (_a = lookup(cat, `${key}_${pluralCategory(lang, count)}`)) !== null && _a !== void 0 ? _a : lookup(cat, `${key}_other`);
        if (form !== undefined)
            return form;
    }
    return lookup(cat, key);
}
/**
 * Translate `key` into the current language, falling back to the source language, then to
 * `values.defaultValue`, then to the key itself. `{{name}}` is filled from `values`; `count`
 * picks the plural form.
 */
export function t(key, values) {
    var _a, _b, _c;
    const count = values && typeof values.count === 'number' ? values.count : undefined;
    const text = (_c = (_b = (_a = find(current, key, count)) !== null && _a !== void 0 ? _a : (current === source ? undefined : find(source, key, count))) !== null && _b !== void 0 ? _b : values === null || values === void 0 ? void 0 : values.defaultValue) !== null && _c !== void 0 ? _c : key;
    if (!values)
        return text;
    return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, name) => {
        const v = values[name];
        if (v === undefined || v === null)
            return m;
        return typeof v === 'number' ? v.toLocaleString(visitorLocale(current)) : String(v);
    });
}
/** Is there a translation for `key` in the current language (not just the English fallback)? */
export function has(key) {
    return find(current, key) !== undefined;
}
/** Subscribe to language/catalog changes. Returns an unsubscribe. (For React's useSyncExternalStore.) */
export function subscribe(fn) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
}
/** Changes on every language or catalog change. (The snapshot for useSyncExternalStore.) */
export function snapshot() {
    return version;
}
/** Dates and numbers in the current language, the way the visitor's region writes them (see visitorLocale). */
export const format = {
    number: (n, opts) => {
        try {
            return new Intl.NumberFormat(visitorLocale(current), opts).format(n);
        }
        catch (_a) {
            return String(n);
        }
    },
    date: (d, opts) => {
        try {
            return new Intl.DateTimeFormat(visitorLocale(current), opts !== null && opts !== void 0 ? opts : { dateStyle: 'medium' }).format(new Date(d));
        }
        catch (_a) {
            return String(d);
        }
    },
    dateTime: (d, opts) => {
        try {
            return new Intl.DateTimeFormat(visitorLocale(current), opts !== null && opts !== void 0 ? opts : { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));
        }
        catch (_a) {
            return String(d);
        }
    },
    /** Minor units as money in the current language: `money(129950, 'EUR')` → "1.299,50 €" in German. */
    money: (minor, currency) => formatMinor(minor, currency, visitorLocale(current)),
};
const appSets = new Set();
const withSlash = (u) => (u.endsWith('/') ? u : `${u}/`);
/** The classic script running right now. Null in a module, after an `await`, in an event, or with no page. */
function runningScript() {
    try {
        return document.currentScript || null;
    }
    catch (_a) {
        return null;
    }
}
/** The script this SDK itself arrived in, when that was a classic script: the host's own, never an app's. */
const sdkScript = runningScript();
/**
 * The address of the bundle calling us, for a UMD build that can't say (its `import.meta.url` is undefined).
 * A bundle loaded with a script tag is `document.currentScript` while it first runs. The script the SDK
 * came in is the host's, so an app whose source the host runs from there is not mistaken for it.
 */
function callingBundleUrl() {
    const script = runningScript();
    if (!script || script === sdkScript)
        return undefined;
    const src = script.src; // an inline script has '', an SVG one has none
    return typeof src === 'string' && src ? src : undefined;
}
/** Where an app's catalogs may be, in order: an exact base, else beside its bundle, else beside the page. */
function appBases(options) {
    if (options.baseUrl)
        return [withSlash(options.baseUrl)];
    const out = [];
    const moduleUrl = options.moduleUrl || callingBundleUrl();
    if (moduleUrl) {
        try {
            const folder = new URL('.', moduleUrl);
            // Vite puts a page's chunks in assets/; the catalogs are beside the page, one folder up.
            const home = /\/assets\/$/.test(folder.pathname) ? new URL('..', folder) : folder;
            out.push(new URL('i18n/', home).toString());
        }
        catch ( /* not a URL with a folder (a blob: or data: script) */_a) { /* not a URL with a folder (a blob: or data: script) */ }
    }
    try {
        out.push(new URL('i18n/', document.baseURI).toString());
    }
    catch (_b) {
        if (!out.length)
            out.push('i18n/');
    }
    return Array.from(new Set(out));
}
async function fetchAppCatalog(set, lang) {
    const known = (name) => set.supplied.has(name) || set.loaded.has(name);
    if (candidates(lang).some(known))
        return;
    const pending = set.fetching.get(lang);
    if (pending)
        return pending;
    const job = (async () => {
        for (const name of candidates(lang)) {
            for (const at of set.bases) {
                try {
                    const res = await fetch(`${at}${name}.json`, { cache: 'default' });
                    if (!res.ok)
                        continue;
                    const type = res.headers.get('content-type') || '';
                    if (type && !type.includes('json'))
                        continue; // a host's index page isn't a catalog
                    const data = (await res.json());
                    if (data && typeof data === 'object') {
                        set.loaded.set(name, data);
                        return;
                    }
                }
                catch ( /* not there, or offline: try the next place */_a) { /* not there, or offline: try the next place */ }
            }
        }
    })().finally(() => { set.fetching.delete(lang); });
    set.fetching.set(lang, job);
    return job;
}
function appCatalogFor(set, lang) {
    for (const name of candidates(lang)) {
        const cat = set.supplied.get(name) || set.loaded.get(name);
        if (cat)
            return cat;
    }
    return undefined;
}
function appFind(set, lang, key, count) {
    var _a;
    const cat = appCatalogFor(set, lang);
    if (typeof count === 'number') {
        const form = (_a = lookup(cat, `${key}_${pluralCategory(lang, count)}`)) !== null && _a !== void 0 ? _a : lookup(cat, `${key}_other`);
        if (form !== undefined)
            return form;
    }
    return lookup(cat, key);
}
function fill(text, values) {
    if (!values)
        return text;
    return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, name) => {
        const v = values[name];
        if (v === undefined || v === null)
            return m;
        return typeof v === 'number' ? v.toLocaleString(visitorLocale(current)) : String(v);
    });
}
/**
 * One app's own words, kept apart from the page's. Use it in any code that may run inside another app's
 * page: a container or widget mounted by Portal or Hub, a panel in Studio. There the SDK is the host's, so
 * `i18n.t` reads the host's words and `i18n.init` would fetch from beside the host's page.
 *
 *   // src/i18n.ts
 *   import en from '../public/i18n/en.json'
 *   export const words = i18n.forApp({ catalogs: { en }, moduleUrl: import.meta.url })
 *   export function useT() {
 *     useSyncExternalStore(words.subscribe, words.snapshot)
 *     return words.t
 *   }
 *
 * The language stays the page's: the host sets it (`i18n.setLanguage`, or its `smartlinks:language`
 * message), and every app's words follow, each loading its own catalog first. Never throws: with nothing
 * found, `t` returns the app's English, then the key.
 */
export function forApp(options = {}) {
    const set = {
        bases: appBases(options),
        source: normalizeLanguage(options.sourceLanguage) || 'en',
        supplied: new Map(),
        loaded: new Map(),
        fetching: new Map(),
    };
    if (options.catalogs)
        for (const [lang, cat] of Object.entries(options.catalogs)) {
            set.supplied.set(normalizeLanguage(lang) || lang, cat);
        }
    appSets.add(set);
    listen();
    const ready = Promise.all([fetchAppCatalog(set, set.source), fetchAppCatalog(set, current)])
        .then(() => { emit(); })
        .catch(() => undefined);
    const appT = (key, values) => {
        var _a, _b, _c;
        const count = values && typeof values.count === 'number' ? values.count : undefined;
        const text = (_c = (_b = (_a = appFind(set, current, key, count)) !== null && _a !== void 0 ? _a : (current === set.source ? undefined : appFind(set, set.source, key, count))) !== null && _b !== void 0 ? _b : values === null || values === void 0 ? void 0 : values.defaultValue) !== null && _c !== void 0 ? _c : key;
        return fill(text, values);
    };
    return {
        ready,
        t: appT,
        has: (key) => appFind(set, current, key) !== undefined,
        language,
        subscribe,
        snapshot,
    };
}
/** Forget loaded catalogs and listeners (tests). */
export function _reset() {
    source = 'en';
    current = 'en';
    base = null;
    loaded.clear();
    supplied.clear();
    listeners.clear();
    appSets.clear();
    version = 0;
}
