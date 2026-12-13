/*
 * This file is part of the xPack project (http://xpack.github.io).
 * Copyright (c) 2021-2026 Liviu Ionescu. All rights reserved.
 *
 * Permission to use, copy, modify, and/or distribute this software
 * for any purpose is hereby granted, under the terms of the MIT license.
 *
 * If a copy of the license was not distributed with this file, it can
 * be obtained from https://opensource.org/license/mit.
 */

// ----------------------------------------------------------------------------

// import * as os from 'node:os'
import { fileURLToPath } from 'node:url'
import * as path from 'node:path'
import * as fs from 'node:fs/promises'
import * as os from 'node:os'

// https://www.npmjs.com/package/tap
import t from 'tap'

// import { Logger } from '@xpack/logger'

// ----------------------------------------------------------------------------

import * as xpm from '../../../../src/index.js'
import { log } from '../../../helpers/index.js'

// ============================================================================

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const fixturesFolderPath = path.join(
  path.dirname(path.dirname(path.dirname(__dirname))),
  'fixtures'
)

// const log = new Logger({ level: 'info' })

// ----------------------------------------------------------------------------

t.test('Package - constructor', (t): void => {
  const packageFolderPath = path.join(fixturesFolderPath, 'package-no-json')
  const xpmPackage = new xpm.Package({
    log,
    packageFolderPath,
  })

  t.equal(xpmPackage.packageFolderPath, packageFolderPath, 'packageFolderPath')

  t.end()
})

await t.test('Package - no package.json', async (t): Promise<void> => {
  const packageFolderPath = path.join(fixturesFolderPath, 'package-no-json')
  const xpmPackage = new xpm.Package({
    log,
    packageFolderPath,
  })

  const jsonPackage = await xpmPackage.readPackageDotJson()
  t.equal(jsonPackage, undefined, 'no package.json')

  await t.rejects(
    async () => await xpmPackage.readPackageDotJson({ withThrow: true }),
    {
      constructor: xpm.InputError,
      message: /no package\.json in folder/,
    },
    'throws InputError for missing package.json'
  )
})

await t.test('Package - bad package.json', async (t): Promise<void> => {
  const packageFolderPath = path.join(fixturesFolderPath, 'package-bad-json')
  const xpmPackage = new xpm.Package({
    log,
    packageFolderPath,
  })

  const jsonPackage = await xpmPackage.readPackageDotJson()
  t.equal(jsonPackage, undefined, 'bad package.json')

  await t.rejects(
    async () => await xpmPackage.readPackageDotJson({ withThrow: true }),
    {
      constructor: xpm.InputError,
      message: /invalid package\.json in folder/,
    },
    'throws InputError for invalid package.json'
  )

  try {
    await xpmPackage.readPackageDotJson({ withThrow: true })
  } catch (error) {
    const { message, cause } = error as xpm.InputError
    t.type(cause, SyntaxError, 'the cause is the parser error')
    t.ok(
      message.endsWith(`: ${(cause as SyntaxError).message}`),
      'the message gives the reason'
    )
  }
})

await t.test('Package - rewritePackageDotJson', async (t): Promise<void> => {
  const temporaryFolderPath = await fs.mkdtemp(path.join(os.tmpdir(), 'xpm-'))
  // console.log(`Temporary folder created at ${temporaryFolderPath}`)

  const fixturePackageFilePath = path.join(
    fixturesFolderPath,
    'rewrite',
    'package.json'
  )
  const destinationFilePath = path.join(temporaryFolderPath, 'package.json')

  await fs.copyFile(fixturePackageFilePath, destinationFilePath)

  const xpmPackage = new xpm.Package({
    log,
    packageFolderPath: temporaryFolderPath,
  })

  const jsonPackage =
    (await xpmPackage.readPackageDotJson()) as xpm.JsonXpmPackage
  t.not(jsonPackage, undefined, 'package.json')
  t.not(xpmPackage.isXpmPackage(), true, 'is not xpm package before rewrite')

  // Make it an xpm package.
  jsonPackage.xpack = {}

  await xpmPackage.rewritePackageDotJson(jsonPackage)

  await xpmPackage.readPackageDotJson()
  t.equal(xpmPackage.isXpmPackage(), true, 'is xpm package after rewrite')

  await fs.rm(temporaryFolderPath, { recursive: true, force: true })
})

t.test('Package - hasNpmScripts', (t): void => {
  const xpmPackage = new xpm.Package({
    log,
    packageFolderPath: '/tmp',
  })

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
  } as unknown as xpm.JsonXpmPackage

  t.not(xpmPackage.hasNpmScripts(), true, 'has no npm scripts')

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
    scripts: {
      start: 'node index.js',
    },
  } as unknown as xpm.JsonXpmPackage

  t.equal(xpmPackage.hasNpmScripts(), true, 'has npm scripts')

  t.end()
})

t.test('Package - hasXpmActions', (t): void => {
  const xpmPackage = new xpm.Package({
    log,
    packageFolderPath: '/tmp',
  })

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
  } as unknown as xpm.JsonXpmPackage

  t.not(xpmPackage.hasXpmActions(), true, 'without xpack has no xpm actions')

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
    xpack: {},
  } as unknown as xpm.JsonXpmPackage

  t.not(xpmPackage.hasXpmActions(), true, 'with empty xpack has no xpm actions')

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
    xpack: {
      actions: {},
    },
  } as unknown as xpm.JsonXpmPackage

  t.not(
    xpmPackage.hasXpmActions(),
    true,
    'with empty xpack.actions has no xpm actions'
  )

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
    xpack: {
      actions: {
        build: 'echo Building...',
      },
    },
  } as unknown as xpm.JsonXpmPackage

  t.equal(xpmPackage.hasXpmActions(), true, 'with top actions')

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
    xpack: {
      buildConfigurations: {
        Debug: {},
      },
    },
  } as unknown as xpm.JsonXpmPackage

  t.not(xpmPackage.hasXpmActions(), true, 'without configuration actions')

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
    xpack: {
      buildConfigurations: {
        Debug: {
          actions: {
            build: 'echo Building Debug...',
          },
        },
      },
    },
  } as unknown as xpm.JsonXpmPackage

  t.equal(xpmPackage.hasXpmActions(), true, 'with configuration actions')

  xpmPackage.jsonPackage = {
    name: 'n',
    version: '1.0.0',
    xpack: {
      buildConfigurations: {
        '{{matrix.builder}}': {
          matrix: {
            builder: ['gcc', 'clang'],
          },
          template: {
            actions: {
              build: 'echo Building Debug {{ matrix.builder }}...',
            },
          },
        },
      },
    },
  } as unknown as xpm.JsonXpmPackage

  t.equal(
    xpmPackage.hasXpmActions(),
    true,
    'with configuration template actions'
  )

  t.end()
})

await t.test(
  'Package - package.json with a byte order mark',
  async (t): Promise<void> => {
    // Generated here, since editors may silently remove the mark.
    const packageFolderPath = await fs.mkdtemp(
      path.join(os.tmpdir(), 'xpm-lib-bom-')
    )
    t.teardown(() => fs.rm(packageFolderPath, { recursive: true }))
    await fs.writeFile(
      path.join(packageFolderPath, 'package.json'),
      '﻿{ "name": "bom", "version": "1.0.0" }\n'
    )

    const xpmPackage = new xpm.Package({
      log,
      packageFolderPath,
    })

    const jsonPackage = await xpmPackage.readPackageDotJson({
      withThrow: true,
    })
    t.equal(jsonPackage?.name, 'bom', 'byte order mark ignored')
  }
)

await t.test(
  'Package - rewrite preserves the file',
  async (t): Promise<void> => {
    const jsonPackage = {
      name: 'a',
      version: '1.0.0',
    } as xpm.JsonXpmPackage

    const rewrite = async (packageFolderPath: string): Promise<string> => {
      const xpmPackage = new xpm.Package({ log, packageFolderPath })
      await xpmPackage.rewritePackageDotJson(jsonPackage)
      return fs.readFile(path.join(packageFolderPath, 'package.json'), 'utf8')
    }
    const expected = (indent: string, eol: string): string =>
      [
        '{',
        `${indent}"name": "a",`,
        `${indent}"version": "1.0.0"`,
        '}',
        '',
      ].join(eol)

    t.equal(await rewrite(t.testdir({})), expected('  ', '\n'), 'new file')

    for (const [indent, eol] of [
      ['\t', '\r\n'],
      ['    ', '\n'],
    ] as const) {
      const folderPath = t.testdir({
        'package.json': `{${eol}${indent}"name": "b"${eol}}${eol}`,
      })
      t.equal(await rewrite(folderPath), expected(indent, eol))
      t.same(await fs.readdir(folderPath), ['package.json'], 'no leftovers')
    }

    // Permissions and symbolic links behave differently on Windows, and
    // permissions are not enforced for root.
    const skip = process.platform === 'win32' || process.getuid?.() === 0

    await t.test('permissions and links', { skip }, async (t) => {
      const folderPath = t.testdir({
        real: { 'file.json': '{}' },
        link: {},
      })
      const realPath = path.join(folderPath, 'real', 'file.json')
      const linkPath = path.join(folderPath, 'link', 'package.json')
      await fs.symlink(realPath, linkPath)
      await fs.chmod(realPath, 0o604)

      await rewrite(path.join(folderPath, 'link'))
      t.ok((await fs.lstat(linkPath)).isSymbolicLink(), 'still a link')
      t.equal((await fs.stat(realPath)).mode & 0o777, 0o604, 'same mode')
      t.equal(await fs.readFile(realPath, 'utf8'), expected('  ', '\n'))

      await fs.chmod(realPath, 0o444)
      await t.rejects(rewrite(path.join(folderPath, 'link')), {
        code: 'EACCES',
      })

      // The temporary file cannot be created.
      await fs.chmod(realPath, 0o644)
      const realFolderPath = path.join(folderPath, 'real')
      await fs.chmod(realFolderPath, 0o555)
      await t.rejects(rewrite(path.join(folderPath, 'link')), {
        code: 'EACCES',
      })
      // Restore, to allow the fixture to be removed.
      await fs.chmod(realFolderPath, 0o755)
    })
  }
)
