# design-review — xpm Core Library

The rules of this skill that are specific to this project. This file is
owned by the project, and it is never regenerated; it extends the
generated `SKILL.md` in this folder, and takes precedence over it where
they differ.

## Scope

- all the sources in `src/` (`index.ts`, `classes/`, `functions/`,
  `data/`, and `types/`);

- the TypeScript configuration (`tsconfig.json`,
  `tsconfig-declarations.json`,
  `maintenance/config/tsconfig-common.json`, `tests/tsconfig.json`);

- the tests in `tests/tap/`, as a statement of the intended behaviour
  (`.taprc` for the coverage policy).

## Using the Library as a Newcomer

The newcomer reads only what a user sees: `README.md`, the published
typings (`dist/index.d.ts` and the `.d.ts` files it exports, after
`npm run compile`), and the pages of the project website in
`website/docs/` (`getting-started`, `install`, `user`, `developer`,
`faq`, and the generated API reference in `api/`).

1. install the package, and import it from an ES module program and
   from TypeScript (the packaging is part of the usability; note what
   happens with `require()`);

2. load a `package.json` with an `xpack` section, and read its
   properties, with `Package` and `DataModel`;

3. define build configurations with a matrix and inheritance, expand
   the names, retrieve one, and initialise it;

4. do the same for actions, and read the resulting commands;

5. use Liquid substitutions with `package`, `properties`, `matrix`,
   `env`, `os`, and `path`, and see what happens with an unknown
   variable or filter;

6. cause each kind of error (bad JSON, bad configuration, bad
   template, bad input) and see whether the message and the error class
   tell what to do;

7. check a version requirement with `Policies`, and detect the
   platform with `PlatformDetector`;

8. write a minimal init template by extending `InitTemplateBase`;

## Reading the Code

2. `src/types/` and `src/data/` (the data model of the `xpack` section
   and the base substitution variables);

3. `src/functions/` (the type guards, the matrix expander, and the
   substitution helpers);

4. `src/classes/errors.ts`, `liquid-engine.ts`, `liquid-drop.ts`, and
   `template-expander.ts` with `combinations-generator.ts`;

5. `src/classes/package.ts` and `data-model.ts`;

6. `src/classes/build-configurations.ts` and `actions.ts`, the
   largest files, in full;

7. `src/classes/init-template-base.ts`, `policies.ts`, and
   `platform-detector.ts`;

8. `tests/tap/`, to see which behaviour is specified, and which is
   not.

Check what would be published with `npm pack --dry-run`, and compare
it with the intention of `.npmignore` and of the `files` field (both
`dist/` and `src/` are published deliberately).

## 1. Defects

Wrong results, wrong expansions, lost or duplicated items, wrong
inheritance order, wrong substitutions, exceptions, and unhandled
cases. Probe each one (see "Confirming Findings with Probes" in
`.github/skills/review-common.md`). Look in particular at:

- the two-phase protocol: calling `get()` or an accessor before
  `initialise()`, calling `initialise()` twice or concurrently, and
  state left behind by a failed initialisation;

- matrix expansion: empty and single-value arrays, non-string values,
  names that collide after expansion, a matrix that refers to another
  parameter, and the ordering of the combinations;

- inheritance: circular chains, diamonds (the same parent reached by
  two paths), a missing parent, an item that inherits from itself, and
  the merge of properties, arrays, and nested objects;

- Liquid substitution: strict variables and filters, nested
  substitutions, values that contain Liquid syntax, escaping, and
  substitution variables shared or mutated between items;

- the validation of the JSON input: wrong types, missing or extra
  properties, empty objects, and the handling of `undefined` and `null`;

- version policies (`semver` ranges, pre-releases) and platform
  detection (unusual `process.platform` and `process.arch` values);

- file system helpers: symbolic links, missing or unreadable folders,
  Windows path separators, and permissions;

- the `assert()` calls: whether they remain in the published code,
  whether they validate user data (they must not), and what the caller
  sees;

- error classes and messages: whether each error names the item and
  the property, and whether the same problem always raises the same
  class.

## 2. Usability

- the clarity of the names of the classes, methods, and substitution
  variables, and of the relationship between `Actions`,
  `BuildConfigurations`, `DataModel`, and `Package`;

- whether the two-phase initialisation is explained where it is
  needed, and whether forgetting a step produces a message that tells
  the caller what to do;

- the use of the library from TypeScript, with the typings only
  (exported types and the constructor parameter interfaces).

## 3. Structure and layering

- The size and the responsibilities of the largest classes
  (`BuildConfigurations`, `Actions`, `InitTemplateBase`): whether
  logic shared by the two collections is duplicated or belongs in a
  common base, and whether a split would simplify them.

- The dependency direction between the folders (`types`, `data`,
  `functions`, `classes`), and cycles between files.

- The packaging: the `exports` map (the `types` condition and the
  `default`), the `files` field, the committed `dist/` and the
  published `src/`, and the declaration files.

- The `dependencies`: whether each one (`@xpack/logger`, `liquidjs`,
  `semver`) is used by `src/`, and whether `liquidjs` listed also in
  `devDependencies` is needed.

- The exported surface (`export *` from every file in `src/index.ts`):
  whether it is larger than the consumers (xpm and the xpm enabled
  projects) need, and whether internal helpers leak.

## 4. Naming and consistency

- Names of members, types, and files; a consistent vocabulary
  (configuration, action, template, matrix, substitution, drop,
  properties) in the code, the comments, and the documentation.

- Consistency between `Actions` and `BuildConfigurations`: the same
  treatment of arguments, the same documentation pattern, and the same
  error classes for the same problems.

- Consistency of the constructor parameter interfaces, and of the
  `initialise()` return values.

## 5. Simplicity and duplication

- The near-identical code in the collections and the items: whether the
  repetition is justified or removable without changing the behaviour.

- Abstractions with a single user.

## 6. Modern TypeScript

- Exported constants and static members used as mutable global state:
  whether they are `readonly`, `as const`, or modifiable by a consumer;
  the sealing of the base substitution variables.

- Types that can drift apart (a string union and a separate map or
  list of the same values).

- Type guards versus assertions and casts for the validation of the
  JSON input; discriminated unions for the variants of the `xpack`
  section.

- The compiler options against the current practice (`strict`,
  `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, and the
  others in `maintenance/config/tsconfig-common.json`), and the TypeScript version
  pinned in `devDependencies` against the syntax that the code could
  use.

## 7. Performance and resources

- The cost of the expansion of a large matrix, and whether the lazy
  initialisation really avoids evaluating unused items.

- Repeated work: Liquid parsing of the same template, deep copies of
  the substitution variables, and repeated file system access.

- The cost of loading the module (the imports of `liquidjs`, `semver`,
  and `@xpack/logger`), and the size of the package.

Measure, do not guess: write a probe that expands a matrix with
thousands of combinations, and report the time and the memory.

## 8. Security

- Liquid templates are evaluated with the data of the user's
  `package.json`: whether a template can read the file system, run
  commands, or reach the global object, and which `liquidjs` options
  (`ownPropertyOnly`, `strictVariables`, root folders for includes)
  are set.

- Prototype pollution through the merge of inherited properties, or
  through keys such as `__proto__` and `constructor` in the JSON input.

- Path handling in `filterPath()` and `chmodRecursively()`: traversal
  outside the intended folder, and the following of symbolic links.

- The environment variables exposed to the templates (`env`), and
  whether the documentation tells the caller.
