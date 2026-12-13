/*
 * This file is part of the xPack project (http://xpack.github.io).
 * Copyright (c) 2026 Liviu Ionescu. All rights reserved.
 *
 * Permission to use, copy, modify, and/or distribute this software
 * for any purpose is hereby granted, under the terms of the MIT license.
 *
 * If a copy of the license was not distributed with this file, it can
 * be obtained from https://opensource.org/license/mit.
 */

// ----------------------------------------------------------------------------

import * as fs from 'node:fs/promises'
import * as os from 'node:os'
import * as path from 'node:path'

// ----------------------------------------------------------------------------

// https://www.npmjs.com/package/tap
import t, { type Test } from 'tap'

import { Logger } from '@xpack/logger'

// ----------------------------------------------------------------------------

import * as xpm from '../../../src/index.js'
import { policies } from '../../helpers/policies.js'

// ============================================================================

const log = new Logger({ level: 'silent' })

const bad = '{{ properties.missing }}'

/**
 * Runs the operation and checks the error which it throws.
 */
const check = async (
  t: Test,
  operation: () => Promise<unknown>,
  suffix: RegExp
): Promise<void> => {
  try {
    await operation()
    t.fail('expected an error')
  } catch (error) {
    t.ok(error instanceof xpm.ConfigurationError, 'class')
    const { message, cause } = error as Error
    t.match(message, suffix, 'message')
    t.ok(cause instanceof Error, 'cause')
    t.ok(cause instanceof Error && message.startsWith(cause.message), 'same')
  }
}

const createDataModel = (xpack: xpm.JsonXpack): xpm.DataModel =>
  new xpm.DataModel({
    log,
    jsonPackage: { name: 'p', version: '1.0.0', xpack },
  })

const createConfiguration = async (
  content: xpm.JsonBuildConfigurationContent
): Promise<xpm.BuildConfiguration> => {
  const { buildConfigurations } = createDataModel({
    buildConfigurations: { c: content },
  })
  await buildConfigurations.initialise()
  return buildConfigurations.get('c')
}

await t.test('error causes - action name template', async (t) => {
  const { actions } = createDataModel({
    actions: {
      [`a-{{ matrix.m }}-${bad}`]: { matrix: { m: ['x'] }, template: 'true' },
    },
  })
  await check(t, () => actions.initialise(), / in action "a-/)
})

await t.test('error causes - matrix value', async (t) => {
  const { actions } = createDataModel({
    actions: {
      'a-{{ matrix.m }}': { matrix: { m: [bad] }, template: 'true' },
    },
  })
  await check(t, () => actions.initialise(), / matrix substitution/)
})

await t.test('error causes - action commands', async (t) => {
  const { actions } = createDataModel({ actions: { a: bad } })
  await actions.initialise()
  const action = actions.get('a')
  await check(t, () => action.initialise(), / commands substitution/)
})

await t.test('error causes - build configuration template', async (t) => {
  const { buildConfigurations } = createDataModel({
    buildConfigurations: {
      [`c-{{ matrix.m }}-${bad}`]: { matrix: { m: ['x'] }, template: {} },
    },
  })
  await check(
    t,
    () => buildConfigurations.initialise(),
    / in buildConfiguration "c-/
  )
})

await t.test('error causes - build configuration', async (t) => {
  for (const [content, suffix] of [
    [{ inherits: [bad] }, / in buildConfiguration "c" inherits/],
    [{ properties: { a: '1' }, dependencies: { d: bad } }, / dependencies/],
    [
      { properties: { buildFolderRelativePath: bad } },
      / in buildConfiguration "c"/,
    ],
  ] as const) {
    const configuration = await createConfiguration(
      content as unknown as xpm.JsonBuildConfigurationContent
    )
    await check(t, () => configuration.initialise(), suffix)
  }
})

await t.test('error causes - template configuration content', async (t) => {
  const { buildConfigurations } = createDataModel({
    buildConfigurations: {
      'c-{{ matrix.m }}': {
        matrix: { m: ['x'] },
        template: { dependencies: { d: bad } },
      },
    },
  })
  await buildConfigurations.initialise()
  const configuration = buildConfigurations.get('c-x')
  await check(
    t,
    () => configuration.initialise(),
    / in buildConfiguration "c-x"$/
  )
})

await t.test('error causes - missing package.json', async (t) => {
  const folderPath = await fs.mkdtemp(path.join(os.tmpdir(), 'xpm-lib-'))
  t.teardown(() => fs.rm(folderPath, { recursive: true, force: true }))
  const xpmPackage = new xpm.Package({ log, packageFolderPath: folderPath })

  try {
    await xpmPackage.readPackageDotJson({ withThrow: true })
    t.fail('expected an error')
  } catch (error) {
    t.ok(error instanceof xpm.InputError, 'class')
    const { cause } = error as Error
    t.equal((cause as NodeJS.ErrnoException).code, 'ENOENT', 'cause')
  }
})

await t.test('error causes - init template rendering', async (t) => {
  class Template extends xpm.InitTemplateBase {
    async generate(): Promise<void> {}
  }

  const folderPath = await fs.mkdtemp(path.join(os.tmpdir(), 'xpm-lib-'))
  t.teardown(() => fs.rm(folderPath, { recursive: true, force: true }))
  await fs.writeFile(path.join(folderPath, 'bad.liquid'), '{{ missing }}')

  for (const [source, errorClass] of [
    ['missing.liquid', xpm.OutputError],
    ['bad.liquid', xpm.TemplateError],
  ] as const) {
    const template = new Template({
      context: {
        log,
        config: { projectName: 'p', properties: {}, cwd: folderPath },
        rootPath: folderPath,
      },
      templatesFolderPath: folderPath,
      propertiesDefinitions: {
        a: { label: 'A', description: 'A', type: 'string', default: 'a' },
      },
      policies,
    })
    await template.run().catch(() => undefined)
    try {
      await template.render({
        sourceFilePath: source,
        destinationFilePath: 'out.txt',
      })
      t.fail('expected an error')
    } catch (error) {
      t.ok(error instanceof errorClass, `class for ${source}`)
      t.ok((error as Error).cause instanceof Error, `cause for ${source}`)
    }
  }
})
