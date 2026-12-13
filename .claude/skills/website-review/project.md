# website-review — xpm Core Library

The rules of this skill that are specific to this project. This file is
owned by the project, and it is never regenerated; it extends the
generated `SKILL.md` in this folder, and takes precedence over it where
they differ.

## Sources of Truth

- the public API: `src/index.ts` and the files that it exports;
- the substitution variables: `src/data/substitutions-variables.ts`;
- the Liquid filters: `src/classes/liquid-engine.ts`;
- the error classes: `src/classes/errors.ts`;
- the usage examples in `website/docs/user/_project/_content.mdx`: run
  each against `dist/` with a probe. Check in particular that getters
  are not shown as methods, and that methods are shown with their
  receiver.

## Version History

- `website/docs/getting-started/_project/_compatibility-notices.mdx`;
- `website/docs/project/history/_project/_content.mdx`;
- the release posts in `website/blog/`;
- `CHANGELOG.md`.

## Project Terms

Use these consistently: xpm, xPack, `package.json`, `xpack` section,
action, build configuration, template, matrix, substitution variable,
property, and inheritance.
