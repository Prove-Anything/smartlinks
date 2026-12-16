import type { TranslationActivity } from '../translationActivity.js';
import type { ResolvedTranslationResponse, TranslationHashOptions, TranslationListParams, TranslationLookupRequest, TranslationLookupResponse, TranslationRecord, TranslationResolveOptions, TranslationRules, TranslationUpdateRequest } from '../types/translations.js';
import type { ListResult, ListOptions } from '../types/list.js';
/** @internal tests only */
export declare function _resetRevisionChecks(): void;
export declare namespace translations {
    function hashText(text: string, options?: TranslationHashOptions): Promise<string>;
    function hashTexts(texts: string[], options?: TranslationHashOptions): Promise<string[]>;
    function normalizeText(text: string, options?: TranslationHashOptions): string;
    function lookup(params: {
        collectionId: string;
    } & TranslationLookupRequest): Promise<TranslationLookupResponse>;
    /**
     * Hear when content is being translated for the first time, in this window or in any app frame
     * it embeds. Hosts use it to show a "translating this page" notice; apps never have to.
     * Returns an unsubscribe function.
     */
    function onActivity(cb: (activity: TranslationActivity) => void): () => void;
    /** The "translating this page" line, in the language being translated into (for a host's banner). */
    function translatingMessage(language: string | null | undefined): {
        text: string;
        lang: string;
        dir: 'ltr' | 'rtl';
    };
    /** Whether a first-time translation is under way right now (see onActivity). */
    function activity(): TranslationActivity;
    function resolve(params: {
        collectionId: string;
    } & TranslationLookupRequest & TranslationResolveOptions): Promise<ResolvedTranslationResponse>;
    /**
     * Admin: the collection's stored translations, a page at a time. Filter by language, content type, where
     * the text appears (`contextKey`), a search (`q`), whether a person edited it (`isOverride`), or whether
     * it misses the site's required wording (`termIssues`). `count` is how many match in all.
     *
     * @example
     * ```typescript
     * let page = await translations.list({ collectionId: 'coll_123', targetLanguage: 'de', limit: 50 })
     * page.items // TranslationRecord[]
     * while (page.nextCursor) {
     *   page = await translations.list({ collectionId: 'coll_123', targetLanguage: 'de', limit: 50, cursor: page.nextCursor })
     * }
     * ```
     */
    function list(named: {
        collectionId: string;
    } & TranslationListParams): Promise<ListResult<TranslationRecord>>;
    function get(translationId: string, params: {
        collectionId: string;
    }): Promise<TranslationRecord>;
    function update(translationId: string, params: {
        collectionId: string;
    } & TranslationUpdateRequest): Promise<TranslationRecord>;
    /** Admin: how many translations exist per language, and how many a person has edited. */
    function summary(params: {
        collectionId: string;
    }): Promise<{
        languages: Array<{
            language: string;
            total: number;
            edited: number;
            issues?: number;
        }>;
    }>;
    /** Admin: where translated text appears for one language (context keys), with counts. 50 a page unless you say. */
    function places(params: {
        collectionId: string;
        targetLanguage: string;
    } & ListOptions): Promise<ListResult<{
        contextKey: string;
        total: number;
        edited: number;
    }>>;
    /** Admin: undo a person's edit with a fresh machine translation. */
    function reset(translationId: string, params: {
        collectionId: string;
    }): Promise<TranslationRecord>;
    /** Admin: the site's translation rules (brief, notes per language, required terms). */
    function rules(params: {
        collectionId: string;
    }): Promise<TranslationRules>;
    /** Admin: replace the site's translation rules. They apply to new translations from now on. */
    function setRules(params: {
        collectionId: string;
    } & (Pick<TranslationRules, 'guidance' | 'languages' | 'terms'>)): Promise<TranslationRules>;
    function clearLocalCache(collectionId?: string): Promise<void>;
}
