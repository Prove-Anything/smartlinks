interface TemplateParameterSchema {
    key: string;
    label?: string;
    type?: string;
    required?: boolean;
    defaultValue?: string;
}
/**
 * A channel's words in other languages, beside the main ones: `languages.de` has the same fields. Each person
 * gets the one they read, if it is finished (an email needs its subject and body), else the main words.
 * See "More than one language" in docs/comms.md.
 */
export interface TemplateLanguages<Words> {
    /** What the main words are written in. Default: the business's main language. */
    language?: string;
    /** The other languages, by code: `de`, `fr-CA`, `zh-Hans`. */
    languages?: Record<string, Partial<Words>>;
}
export interface TemplateBase {
    id: string;
    collectionId: string;
    name: string;
    description?: string;
    type: 'pdf' | 'email' | 'multichannel' | 'label';
    resizeMode?: string;
    pdf?: {
        base: {
            url: string;
        };
        orientation: 'portrait' | 'landscape';
    };
    channels?: {
        email?: {
            subject: string;
            body: string;
        } & TemplateLanguages<{
            subject: string;
            body: string;
        }>;
        sms?: {
            body: string;
        } & TemplateLanguages<{
            body: string;
        }>;
        push: {
            title: string;
            body: string;
            url?: string;
            iconUrl?: string;
        } & TemplateLanguages<{
            title: string;
            body: string;
            url: string;
        }>;
        wallet?: {
            header: string;
            body: string;
            imageUri?: string;
        };
    };
    parameters: TemplateParameterSchema[];
    subject?: string;
    body?: string;
    css?: string;
    public?: boolean;
    engine?: string;
    component?: string;
    defaultProps?: Record<string, any>;
    collections?: string[];
    [k: string]: any;
}
export interface Template extends TemplateBase {
    deleted?: boolean;
    deletedAt?: string;
}
export type TemplateInput = Omit<TemplateBase, 'id' | 'collectionId'>;
export type TemplateUpdate = Partial<Omit<TemplateBase, 'id' | 'collectionId'>>;
export type TemplatePublic = TemplateBase;
export interface TemplateRenderRequest {
    props: Record<string, any>;
    /** With a channel, the answer is that channel's words as they would be sent. */
    channel?: 'email' | 'sms' | 'push' | 'whatsapp';
    /** Show it in this language. Default: the contact's, when there is a `contactId`, else the main words. */
    language?: string;
    contactId?: string;
}
export interface TemplateRenderResponse {
    ok: boolean;
    html: string;
}
export interface TemplateRenderSourceRequest {
    engine: 'liquid';
    source: string;
    props?: Record<string, any>;
    component?: string;
}
export interface TemplateRenderSourceResponse {
    ok: boolean;
    html: string;
}
export {};
