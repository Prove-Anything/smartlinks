import type { AppDataAction, AppDataDeclaration, AppDataType, AppHeadlessDeclaration } from './types/headless.js';
export interface HeadlessIssue {
    /** Where: e.g. `headless.purpose`, `data.types.faq.item.fields.answer`. */
    path: string;
    message: string;
}
export interface HeadlessValidation {
    ok: boolean;
    errors: HeadlessIssue[];
    warnings: HeadlessIssue[];
    /**
     * The read recipe for each type: the declared one, else the standard one for its storage — plus what
     * the call returns and where an item's fields are. Those two always come from the storage kind (the
     * platform's response shape), never from the app, so a custom recipe can't leave them out.
     */
    recipes: Record<string, {
        list: string;
        get?: string;
        returns: string;
        item: string;
    }>;
    /** How a site calls each declared action, and what comes back. Only when the app declares `data.actions`. */
    actions?: Record<string, {
        call: string;
        returns: string;
    }>;
}
/**
 * What a type's read calls return, and where one item's declared fields live — fixed by the storage
 * kind (see app-objects.md "Paginated List Responses"). Sites must read items from `response.items`.
 */
export declare function responseShape(type: AppDataType): {
    returns: string;
    item: string;
};
/** The standard SDK read calls for a type, from how it's stored. `appId` / `collectionId` are the caller's variables. */
export declare function standardRecipe(type: AppDataType): {
    list: string;
    get?: string;
};
/**
 * How a site calls a declared action, and what comes back. The fixed part of the body goes last, so what a
 * visitor typed can't replace it. `input`, `appId` and `collectionId` are the caller's variables.
 */
export declare function actionRecipe(action: AppDataAction): {
    call: string;
    returns: string;
};
export interface ValidateOptions {
    /** Real items per type id (each item's `data` zone JSON), e.g. sampled from a test collection. */
    samples?: Record<string, Array<Record<string, unknown>>>;
}
/** Validate a manifest's `data` (types and actions) + `headless` blocks. */
export declare function validate(manifest: {
    data?: AppDataDeclaration;
    headless?: AppHeadlessDeclaration;
    [k: string]: any;
}, opts?: ValidateOptions): HeadlessValidation;
