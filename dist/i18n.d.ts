export type Catalog = {
    [key: string]: string | Catalog;
};
export interface I18nInitOptions {
    /** Where the catalogs are. Default: `i18n/` next to the app's page (its bundle). */
    baseUrl?: string;
    /** The language to start in. Default: the host's `lang`, else `<html lang>`, else the browser's, else English. */
    language?: string;
    /** Catalogs supplied directly instead of fetched (tests, or an app that bundles its own). Keyed by language. */
    catalogs?: Record<string, Catalog>;
    /** The app's source language. Default 'en'. */
    sourceLanguage?: string;
    /**
     * The languages the site has turned on (its collection's languages). Languages are the business's
     * choice: with no language from the host or the page, the browser's is used only when it is one of
     * these; otherwise the app stays in its source language. Not given: never the browser's.
     */
    languages?: string[];
}
/**
 * The text direction for a language: 'rtl' for Arabic, Hebrew, Persian, Urdu and the like, else 'ltr'.
 * Set it on the page (`document.documentElement.dir`) so the layout mirrors; Tailwind's start/end
 * classes (ms-, pe-, text-start, ...) then follow by themselves.
 */
export declare function textDirection(code: string | null | undefined): 'rtl' | 'ltr';
/** The language the host asked for, in a normal form ('zh-hans' -> 'zh-Hans', 'FR' -> 'fr'). */
export declare function normalizeLanguage(code: string | null | undefined): string | null;
/**
 * Which language to start in: what the host passed, else the page's, else the browser's when the site
 * has turned that language on (`approved`), else the source. A language the business hasn't chosen is
 * never picked from the browser alone.
 */
export declare function detectLanguage(approved?: string[]): string;
/**
 * Load the source catalog and the current language's. Call once before the first render; safe to
 * call again. Never throws: with nothing found, `t` returns the keys' English or the keys.
 */
export declare function init(options?: I18nInitOptions): Promise<void>;
/** Switch language (loads its catalog first, so the switch happens in one step). */
export declare function setLanguage(lang: string): Promise<void>;
/** The language in use. */
export declare function language(): string;
/**
 * Translate `key` into the current language, falling back to the source language, then to
 * `values.defaultValue`, then to the key itself. `{{name}}` is filled from `values`; `count`
 * picks the plural form.
 */
export declare function t(key: string, values?: Record<string, unknown> & {
    count?: number;
    defaultValue?: string;
}): string;
/** Is there a translation for `key` in the current language (not just the English fallback)? */
export declare function has(key: string): boolean;
/** Subscribe to language/catalog changes. Returns an unsubscribe. (For React's useSyncExternalStore.) */
export declare function subscribe(fn: () => void): () => void;
/** Changes on every language or catalog change. (The snapshot for useSyncExternalStore.) */
export declare function snapshot(): number;
/** Dates and numbers in the current language, the way the visitor's region writes them (see visitorLocale). */
export declare const format: {
    number: (n: number, opts?: Intl.NumberFormatOptions) => string;
    date: (d: Date | string | number, opts?: Intl.DateTimeFormatOptions) => string;
    dateTime: (d: Date | string | number, opts?: Intl.DateTimeFormatOptions) => string;
    /** Minor units as money in the current language: `money(129950, 'EUR')` → "1.299,50 €" in German. */
    money: (minor: number, currency: string) => string;
};
export interface AppWordsOptions {
    /** This app's English (and any other languages it bundles), keyed by language. */
    catalogs?: Record<string, Catalog>;
    /**
     * The URL of the app's own code: pass `import.meta.url`. Its catalogs are fetched from `i18n/` beside
     * the bundle (a page chunk under `assets/` looks one folder up), so a container mounted in Portal reads
     * its own `fr.json`, not Portal's. In a dev server, where the code isn't in a bundle, the page's own
     * `i18n/` folder is tried next.
     *
     * A UMD build has no `import.meta.url` (Vite compiles it to `undefined`). When a host loads that build
     * with a script tag, the script's own address is used instead, as long as `forApp` is called while the
     * bundle first runs (at the top of a module, not inside a component).
     */
    moduleUrl?: string;
    /** Where the catalogs are, when you know exactly (overrides moduleUrl). */
    baseUrl?: string;
    /** The app's source language. Default 'en'. */
    sourceLanguage?: string;
}
export interface AppWords {
    /** Loads this app's words for the language in use. Await it (or wait on `snapshot`) before first render. */
    ready: Promise<void>;
    /** Translate with this app's words, in the page's language. Same rules as `i18n.t`. */
    t: typeof t;
    /** Is there a translation for `key` in the language in use (not just the English fallback)? */
    has: (key: string) => boolean;
    /** The page's language (shared by every app on the page). */
    language: () => string;
    /** Language or catalog changes. For useSyncExternalStore. */
    subscribe: (fn: () => void) => () => void;
    /** Changes on every language or catalog change. */
    snapshot: () => number;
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
export declare function forApp(options?: AppWordsOptions): AppWords;
/** Forget loaded catalogs and listeners (tests). */
export declare function _reset(): void;
