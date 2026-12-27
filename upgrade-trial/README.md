# The upgrade trial

Real apps written for SDK 2, moved to this SDK in one go by `smartlinks-upgrade`, then type-checked.

The tool's own tests say what it does with code written for the test. This says what it does with code
nobody wrote for it, and it is how each of the tool's mechanical steps was found: move a real app, read
the errors that are left, and ask which of them a script could have done.

```
npm run upgrade:trial                 # run, and compare with the baseline
npm run upgrade:trial -- --errors     # also print each error left
npm run upgrade:trial -- --only smartlinks-app-example
npm run upgrade:trial -- --update     # agree the numbers as the new baseline
npm run upgrade:trial -- --beside C:/code/smartlinks   # from a second checkout: the apps are beside that one
```

## What it does

For each app in `apps.json` that is checked out beside this repository with its packages installed, it
plans the move in memory and type-checks the result as if this SDK were installed in the app. **Nothing
is written, copied or installed, in the app or anywhere else.** An app that isn't there is left out.

Two numbers per app:

| | |
|---|---|
| `before` | type errors with this SDK and the app's code untouched |
| `after` | type errors once the tool's automatic changes are in place: what is left for a person |

## The rule

`baseline.json` holds the last agreed numbers and the commit each app was at. **`after` may only go
down.** A change to the SDK's surface or to the tool that leaves more for a person fails the run, for the
same app at the same commit. An app that has moved on since the baseline is reported, not compared: run
with `--update` to take its new numbers.

It is not part of `npm test`: it needs the apps and takes a few minutes. Run it before a release that
changes the SDK's surface or the tool.

## What the numbers don't say

- It type-checks; it doesn't build or run the apps. A call reached through `any` compiles whatever it
  does, and the tool lists those separately (its `untyped` pass).
- The apps keep the UI packages they have installed, built for SDK 2.
- `after` is not "nothing left to do". Paging by `offset`, sorting, and calls that no longer exist need a
  decision each; the tool lists them in its report.

## Adding an app

Add it to `apps.json` (`dir` is relative to this repository), run with `--update`, and commit both
files. Pick apps that use the SDK in different ways: the next mechanical step is in the errors the new
one leaves.
