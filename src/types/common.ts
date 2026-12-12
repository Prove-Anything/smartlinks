// src/types/common.ts

export type IdField = 'userId' | 'contactId'

/**
 * What deleting a thing answers, on every delete: the id of what was deleted. A few say more beside it
 * (a file says `softDeleted` when it was only marked deleted). Deleting what is not there rejects with a
 * 404 where the API can tell.
 */
/**
 * What a visitor gets of an object the business shapes itself (an app's config, a settings group): the same
 * fields, without the `admin` and `owner` blocks the public read leaves out. The admin read gives `T`.
 */
export type Public<T> = Omit<T, 'admin' | 'owner'>

export interface Deleted {
  /** The id of the thing deleted, as it was in the call */
  id: string
  deleted: true
}
