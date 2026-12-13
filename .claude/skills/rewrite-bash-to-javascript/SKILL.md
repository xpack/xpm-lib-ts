---
name: rewrite-bash-to-javascript
description: 'Rewrite a bash/shell script (.sh) in the xpm Core Library project as an ES module Node.js script (.mjs), following the conventions of the create-javascript-mjs skill. Use when the user asks to "rewrite", "convert", "port", or "translate" a bash script into JavaScript/Node.js, or to replace a shell script with a .mjs equivalent.'
argument-hint: 'Path to the .sh script to convert, e.g. maintenance/scripts/<name>.sh'
---

<!--
DO NOT EDIT! Automatically generated from template file:
npm-packages-helper/templates/common/.github/skills/rewrite-bash-to-javascript/SKILL-liquid.md;
put the project rules in .github/skills/project.md (all the skills) or
in .github/skills/rewrite-bash-to-javascript/project.md (this skill only);
see .github/skills/README.md.
-->

# Rewrite Bash Scripts to JavaScript — xpm Core Library

## When to Use

- The user asks to rewrite, convert, port, or translate a `.sh` file
  (for example under `maintenance/scripts/`) into JavaScript/Node.js.

For a new script that has no `.sh` original, use
[create-javascript-mjs](../create-javascript-mjs/SKILL.md) instead.

Read the project facts first: `.github/skills/project-defaults.md` (the
defaults), `.github/skills/project.md` (the differences of the project),
and `project.md` in this folder, if it exists. A heading that is absent
from `project.md` keeps the default; where the files disagree, the later
one in this list takes precedence, and all of them take precedence over
this file.

## Step 1 — General Conventions

Follow all the conventions of
[create-javascript-mjs](../create-javascript-mjs/SKILL.md) (module
system, header, arguments, style, external tools, file discovery,
dependencies, wiring). The steps below add only what is specific to
converting a bash script.

## Step 2 — Bash-Specific Replacements

- **Header comment**: keep the copyright and MIT permission notice of the
  `.sh` version, adapted to block-comment style.
- **Script location**: replace `$0` / `dirname "$0"` with
  `fileURLToPath(import.meta.url)` and `path.dirname(...)`.
- **File discovery**: replace `find` invocations with `globSync`, keeping
  the ignore patterns of the original.
- **Error handling**: replace `set -o errexit` / `set -o nounset` with
  explicit checks that print a clear message with `console.error(...)`
  and return the status 1 up to `main()`, which assigns it to
  `process.exitCode`; never call `process.exit()` (see "Structure and
  exit status" in create-javascript-mjs).
- **Output**: replace `echo` with `console.log` / `console.error`.
- **Running external tools**: replace the bash `run_verbose` helper (which
  echoes the command and runs it) with `execFileSync` or `spawnSync` and
  `stdio: 'inherit'`.
- **Wiring**: update the corresponding entry in `package.json` to
  invoke the script with `node`, for example
  `"<name>": "node maintenance/scripts/<name>.mjs"`. The top-level
  `package.json` has npm scripts, in `scripts`.
  Remove the now-unused `.sh` file only if the user confirms it is no
  longer needed elsewhere.

## Step 3 — Verify

- Run the new `.mjs` script directly and compare its effect against the
  original `.sh` script on the same input.
- Run the corresponding `npm run <script>` command to confirm the
  `package.json` wiring end-to-end.
