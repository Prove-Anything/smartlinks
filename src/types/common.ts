// src/types/common.ts

export type IdField = 'userId' | 'contactId'

/**
 * What deleting a thing answers, on every delete: the id of what was deleted. A few say more beside it
 * (a file says `softDeleted` when it was only marked deleted). Deleting what is not there rejects with a
 * 404 where the API can tell.
 */
export interface Deleted {
  /** The id of the thing deleted, as it was in the call */
  id: string
  deleted: true
}
