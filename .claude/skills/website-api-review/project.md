# website-api-review — xpm Core Library

The rules of this skill that are specific to this project. This file is
owned by the project, and it is never regenerated; it extends the
generated `SKILL.md` in this folder, and takes precedence over it where
they differ.

## Order of the Pages

Read the classes in the order of use: `Package`, `DataModel`,
`BuildConfigurations`, `BuildConfiguration`, `Actions`, `Action`,
`InitTemplateBase`, `Policies`, `PlatformDetector`, the error classes,
and then the engine, the drops, and the expansion classes.

## Sources of Truth

- the public API: `src/index.ts` and the files that it exports;
- the substitution variables: `src/data/substitutions-variables.ts`;
- the Liquid filters: `src/classes/liquid-engine.ts`.

## Claims to Check

- the two-phase protocol: which members need `initialise()`, and what
  `initialise()` returns (`true` first, `false` afterwards);
- the exceptions: the class that is thrown, including errors raised by
  `assert()`;
- the combination limit (`COMBINATIONS_GENERATOR_MAX_COMBINATIONS_LIMIT`)
  and the substitution limits in `functions/perform-substitutions.ts`;
- the inheritance order and the merging of properties;
- the defaults of the policies, and the version thresholds.

## Subjects Each Class Page Needs

The two-phase protocol, the matrix templates, inheritance, the
substitution variables and filters available at that level, and the
errors.

## Vocabulary

xpm, xPack, `xpack` section, action, build configuration, template,
matrix, substitution variable, drop, property, and inheritance.
