# Project Rules — xpm Core Library

This file is owned by the project; it was created from the template
`npm-packages-helper/templates/first-time/.claude/project-liquid.md`
and is never regenerated.

`CLAUDE.md` imports this file. Put here only the rules for this
project; the rules common to all projects are generated into
`CLAUDE.md` and are changed in the `npm-packages-helper` templates.
Where a rule here contradicts `CLAUDE.md`, the rule here applies.

## Project

`@xpack/xpm-lib` is a TypeScript library, published as an ES module only
(Node.js >= 22.12), with the xpm core: `package.json` parsing, `xpack`
section handling, actions, build configurations, Liquid template
substitutions, and init templates. It is used by the `xpm` CLI and by the
xPack extension for VS Code.

Work is done on `development`; `master` is the stable branch, and
`website` publishes the website.

## Layout

- `src/`: the sources; the public API is exported only through
  `src/index.ts`. See `src/README.md`.
- `tests/tap/`: the tests, which mirror `src/`; the fixtures are in
  `tests/fixtures/`, and the helpers in `tests/helpers/`.
- `dist/`: the compiled output, tracked by git.
- `website/`: the Docusaurus site.
- `maintenance/`: configurations (`config/`), scripts, review reports,
  and notes (`docs/`).

## Build Commands

```sh
npm run compile        # tsc, two passes (code, then declarations)
npm run compile-tests  # type check of the sources and tests
npm run lint           # ESLint on src/
npm run prettier       # format src/ and tests/
npm run fix-compile    # prettier, eslint --fix, and compile
npm test               # compile, lint, and tap with coverage
npm run test-all       # tap, without coverage
npm run test-one -- tests/tap/classes/policies.ts
```

The tests use tap 21; `.taprc` requires 100% coverage of the branches,
functions, lines, and statements, and checks the types.

`npm install` runs `prepare`, which deletes `dist/`, rewrites the sources
with prettier, lints, and compiles.

## Architecture

- <b>Two-phase lazy evaluation.</b> `Actions` and `BuildConfigurations`
  are first initialised with `initialise()`, which only expands the
  template names with the matrix parameters. Each `Action` or
  `BuildConfiguration` returned by `get()` must itself be initialised
  before its content, inheritance, and substitutions are evaluated.
  `initialise()` returns `true` on the first call, and `false` afterwards.
- <b>Matrix expansion.</b> `TemplateExpander`, `CombinationsGenerator`,
  and `functions/matrix-expander.ts` turn a `{ matrix, template }` entry
  into named items.
- <b>Liquid substitutions.</b> `LiquidEngine` adds the custom filters, and
  `LiquidPropertiesDrop` and `LiquidMatrixDrop` give strict access to the
  variables, which are layered: the base (`env`, `os`, `path`), then
  `DataModel` (`package`, `properties`), then each configuration or action
  (`configuration`, inherited `properties`, `matrix`).
- <b>Inheritance.</b> A build configuration may inherit from several
  others; circular references are detected.
- <b>Dependency injection.</b> Classes receive the engine, the variables,
  and a `@xpack/logger` instance in a constructor parameter object.
- <b>Errors.</b> Use the classes in `classes/errors.ts`.

## TypeScript Rules of This Project

- Prefix the protected and private members with an underscore
  (`_isInitialised`).
- Do not use `any`; use `unknown` when the type is not known.
- Relative imports use explicit `.js` extensions.
