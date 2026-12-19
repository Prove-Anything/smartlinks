export interface SmartLinksContext {
    collectionId?: string;
    appId?: string;
    productId?: string;
    proofId?: string;
    /**
     * Which variant of the product the visitor's link was for. Filled from the container's `variantId`
     * prop, else `variantId` or the link's own `variant` on the address (docs/utils.md, "A variant or
     * batch on the link").
     */
    variantId?: string;
    /** Which batch of the product the visitor's link was for: the `batchId` prop, else `batchId` / `batch` on the address. */
    batchId?: string;
    /**
     * The release channel the host is running this build as (e.g. 'dev' in Forge's preview of a Test
     * build). SL.functions uses it to call that channel's server functions. Absent in production.
     */
    appChannel?: string;
    /** Limits `appChannel` to one app (where several apps share a page, e.g. a portal preview). */
    appChannelApp?: string;
    /**
     * Forge's preview pass: lets this preview run the app's in-progress server code
     * (`appChannel: 'preview'`) on this collection. Set by Forge; never present elsewhere.
     */
    slPreview?: string;
    /**
     * Where the app's page lives on the business's address when served as an app page
     * (`/_apps/<name>`): build share links to the app from it. Absent elsewhere.
     */
    basePath?: string;
    /** Any other declared view params (e.g. pageId, voteId, orientation, tvMode). */
    [key: string]: string | undefined;
}
/**
 * Merge the app's context from `overrides` (e.g. container props) → URL hash query → URL search,
 * with the FIRST source winning (props override the URL, hash overrides search). Safe in non-browser
 * environments (returns just the overrides). Empty-string values are kept (a param that was set to "").
 *
 * @example
 *   // Works identically whether embedded as a page (URL) or a container (props):
 *   const { collectionId, productId } = SL.readContext(containerProps)
 */
export declare function readContext(overrides?: Record<string, string | undefined>): SmartLinksContext;
