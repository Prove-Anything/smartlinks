// src/types/functionCalls.ts
//
// What a server function can do for people and conversations, through `ctx.sl`: contacts, user groups, what
// people agreed to receive, messages to staff, the app's own cases and threads, the business's Messages, and
// the replies to what the app sent. docs/server-functions.md, "People and conversations".
//
// "Needs collection authority" means the function is declared with `authority: 'collection'` (or runs on a
// schedule or an event). Without it the call throws `NEEDS_COLLECTION_AUTHORITY`; without the permission it
// throws `CAPABILITY_DENIED`. An id that is not this business's answers `null` (or `false`), never an error.
export {};
