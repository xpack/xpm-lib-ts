# code-review — xpm Core Library

The rules of this skill that are specific to this project. This file is
owned by the project, and it is never regenerated; it extends the
generated `SKILL.md` in this folder, and takes precedence over it where
they differ.

## Review Scope

Do not review `dist/` (compiled output, committed separately as "dist
update"), `node_modules/`, `website/`, or the generated common files
(the workflows, and the `_common` folders under `website/`), which are
produced by `generate-top-commons`. Do not review `src/README.md`,
or `tests/CODE-REVIEW.md` as code, but note when
a change makes them stale.

## Naming and style

- The code passes `npm run lint` (ESLint with typescript-eslint and
  prettier, `maintenance/config/eslint.config.js`) and is formatted by `npm run
  prettier` (`maintenance/config/.prettierrc.json`); the repository style is
  no semicolons and single quotes, as the prettier configuration
  states.

- Classes, interfaces, and types are `PascalCase`; functions, methods,
  properties, and variables are `camelCase`; protected and private
  members start with an underscore (`_isInitialised`).

- Interfaces for constructor parameter objects are named
  `<Class>ConstructorParameters`, as in the existing classes.

- Imports follow the existing layout: `node:` modules first, then
  packages, each with the URL comment used in the file, then the
  relative imports.

- The change follows the patterns already used elsewhere in the code
  base (the two-phase initialisation, the dependency injection through
  constructor parameters, the error hierarchy), or has a visible reason
  not to.

## Documentation (TSDoc)

- The tags follow "Documentation" in `CLAUDE.md`: `@remarks` after
  the summary (why the member is useful, how to use it, then notes),
  `@param` before `@returns`, and a blank line before `@throws {@link
  Name}` with the description on the next line; no `@public` or
  `@internal`; no `@throws` for assertions; HTML lists (`<ol>`, `<ul>`,
  `<li>`, with `<b>`, `<i>`, `<code>`) inside `@remarks` lists.

## API and packaging

- A new public member is exported through `src/index.ts`; nothing that
  should be private is exported; `liquidjs` is deliberately not
  re-exported.

- The entry points are `exports`, `main`, and `typings`.

## Correctness and robustness

- Two-phase protocol: the constructor does no expensive work;
  `initialise()` is idempotent (guarded by `_isInitialised`), returns
  `Promise<boolean>`, and a method that needs initialisation fails
  clearly when called before it. A collection's `initialise()` expands
  names only; the content of an item is evaluated by the item's own
  `initialise()`.

- Matrix expansion: names are unique after expansion, an empty or
  missing matrix is handled, a duplicate name is reported, and the
  generated order is deterministic.

- Inheritance: circular references are detected and reported with the
  chain; multiple parents are merged in the documented order; a missing
  parent is an error that names the item.

- Liquid: unknown variables and filters fail (strict mode) with an error
  from `errors.ts` that names the item; the layered substitution
  variables are not mutated across items; `hasLiquidSyntax()` agrees
  with what the engine evaluates.

- Errors: the most specific class of `errors.ts` is used (`JsonSyntaxError`,
  `ConfigurationError`, `TemplateError`, `InputError`,
  `PrerequisitesError`, `OutputError`), the message names the offending
  item, and errors are thrown synchronously where possible, not wrapped
  in a rejected promise.

- Input handling: `undefined`, `null`, empty strings and objects, values
  of the wrong JSON type, and non-string array elements are validated
  with the type guards in `functions/is-something.ts`.

- File system and platform code (`chmod-recursively`, `filter-paths`,
  `platform-detector`): behaviour on Windows paths, symbolic links, and
  missing folders; no hard-coded path separators.

- `assert()` is never used to validate user data.

- Type safety: no `any` (use `unknown` and guards), no non-null
  assertions without justification, and no casts instead of guards.

## Tests

- Every behaviour added or changed has a test in `tests/tap/`, in the
  file that mirrors the source file; a defect fix has a test that
  fails without the fix.

- Tests follow the existing files (`import { test } from 'tap'`, the
  helpers in `tests/helpers/`, the fixtures in `tests/fixtures/`), and
  check the exact error class and message, not only that something
  threw.

- The coverage stays at 100% for branches, functions, lines, and
  statements (`.taprc`); `tests/coverage-map.js` is updated when a
  source file is added or renamed.

- The tests check both the success and the failure paths of an expansion.

## Tooling Verification

`npm test` compiles, type checks the tests, and lints first, then runs
`tap --show-full-coverage`.
Do not run `npm run prettier` or `npm run fix-compile`, which modify the
files. Preserve the existing inline `eslint-disable` comments.
