// SDK 3's one rule for arguments (docs/conventions.md): at most one positional argument, the id of the thing
// the call is about; everything else is named, in one object. A call still made the SDK 2 way (ids in a row)
// is a mistake no type-check sees where the app's types are loose, so each function checks its own
// arguments and says so at once, before anything is sent.

/** A function was called the SDK 2 way: ids in a row where SDK 3 names them. `smartlinks-upgrade` moves these calls. */
export class SdkArgumentsError extends Error {
  readonly code = 'SDK_ARGUMENTS'
  constructor(readonly fn: string, readonly usage: string) {
    super(`${fn} was called the SDK 2 way. In SDK 3 it is ${usage}: only the thing's own id comes first, and everything else is named in one object. Run \`npx smartlinks-upgrade\` to move these calls.`)
    this.name = 'SdkArgumentsError'
  }
}

const isObject = (v: unknown): boolean => v !== null && typeof v === 'object' && !Array.isArray(v)

/**
 * Check a call's arguments against the rule. `usage` is how the call is written now, e.g.
 * `products.get(productId, { collectionId })` (an own id first) or `products.list({ collectionId, … })`.
 */
export function checkArgs(usage: string, args: ArrayLike<unknown>, ownId: boolean): void {
  const ok = ownId
    ? typeof args[0] === 'string' && args.length <= 2 && (args[1] === undefined || isObject(args[1]))
    : args.length <= 1 && (args[0] === undefined || isObject(args[0]))
  if (!ok) throw new SdkArgumentsError(usage.slice(0, usage.indexOf('(')), usage)
}
