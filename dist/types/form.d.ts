/** The fields the server adds to every form. */
export interface FormEnvelope {
    id: string;
    collectionId: string;
    /** ISO 8601 */
    createdAt: string;
    /** ISO 8601 */
    updatedAt: string;
    /** Only on a removed form (`forms.get` still returns it) */
    deleted?: true;
    /** ISO 8601; only on a removed form */
    deletedAt?: string;
}
/**
 * A form as stored. Its definition (fields, title, settings) is whatever the editor that made it saved:
 * the server keeps it as it is and adds the envelope fields. Say what yours holds: `forms.get<MyForm>(…)`.
 */
export type Form<T = any> = T & FormEnvelope;
