/**
 * `x.adminIf(isAdmin)`: a namespace's admin functions or its public ones, chosen by the `isAdmin` the host
 * passed in. For screens that serve staff and visitors alike. It makes no request and keeps nothing: it hands
 * back `x.admin` or `x`, and the call after it is the same as calling that directly.
 *
 *   x.get(…)                  always public
 *   x.admin.get(…)            always admin: it fails for someone who isn't
 *   x.adminIf(isAdmin).get(…) admin when isAdmin is true, public when it is false
 *
 * Only functions both have can be called through it. A fixed choice is written directly (`x.admin.get`, or
 * the plain `x.get`), never as `adminIf(true)` or `adminIf(false)`. See docs/conventions.md.
 */
export function pickAdmin<A, P>(where: string, isAdmin: boolean, admin: A, pub: P): A | P {
  if (typeof isAdmin !== 'boolean') {
    throw new TypeError(`${where}.adminIf(isAdmin) takes true or false: the isAdmin the host passed in. It was given ${isAdmin === null ? 'null' : typeof isAdmin}. For a call that is always admin, use ${where}.admin.<function>; for one that is always public, ${where}.<function>.`)
  }
  return isAdmin ? admin : pub
}
