# Generated files — xpm Core Library

<!--
DO NOT EDIT!
Automatically generated from template file: npm-packages-helper/templates/common/maintenance/docs/README-TOP-COMMONS-liquid.md.
-->

Some of the files of this project are generated from the Liquid
templates of
[`npm-packages-helper`](https://github.com/xpack/npm-packages-helper)
(the `@xpack/npm-packages-helper` package), with the properties in
`maintenance/config/top-templates.json`. Each of them starts with a
`DO NOT EDIT!` notice that names its template, and most of them are
read-only; to list them, run in the top folder:

```sh
git grep -l 'DO NOT EDIT!'
```

Some properties of `package.json` (scripts, actions, and dependencies)
are also merged from the templates.

Do not edit the generated files; change the template in the helper, or
the properties in `top-templates.json`, and regenerate them. The files
created only once, when the project was initialised (for example
`.claude/project.md` and the `project.md` files of the skills), are
owned by the project, and are edited in place.

## Linking the helper

The helper is not a dependency of this project; the
`generate-top-commons` script runs it from
`node_modules/@xpack/npm-packages-helper`, which must be a link to a
writable clone of the helper.

Register the clone once, with `npm link` in its folder:

```sh
rm -rf ~/Work/xpack/npm-packages-helper.git && \
mkdir -p ~/Work/xpack && \
git clone \
  https://github.com/xpack/npm-packages-helper.git \
  ~/Work/xpack/npm-packages-helper.git

(cd ~/Work/xpack/npm-packages-helper.git; npm link)
```

Then link it into this project, in the top folder:

```sh
npm install
npm run npm-link-helper
```

`npm run deep-clean` removes the link, and `npm install` may remove it;
run `npm run npm-link-helper` again after them.

## Regenerating the files

In the top folder of this project, preview the changes, then apply them:

```sh
npm run generate-top-commons -- --dry-run
npm run generate-top-commons
```

Review all the changes before committing them. A change of the helper
is committed in the helper first; the regenerated files are committed
in each project that uses it, separately.
