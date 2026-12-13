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
// import { fileURLToPath } from 'node:url'
// import * as path from 'node:path'

// https://www.npmjs.com/package/tap
import t from 'tap'

// ----------------------------------------------------------------------------

import * as xpm from '../../../src/index.js'
import { log } from '../../helpers/index.js'

// ============================================================================

// const __filename = fileURLToPath(import.meta.url)
// const __dirname = path.dirname(__filename)
// const fixturesFolderPath = path.join(path.dirname(__dirname), 'fixtures')

// const log = new Logger({ level: 'info' })

// ----------------------------------------------------------------------------

await t.test('DataModel - constructor', async (t): Promise<void> => {
  const jsonNoXpack = { name: 'test', version: '1.2.3', xpack: [] }
  t.throws(
    () => {
      new xpm.DataModel({
        log,
        jsonPackage: jsonNoXpack as xpm.JsonXpmPackage,
      })
    },
    { message: /xpack section missing/ },
    'throws with "xpack section missing"'
  )
  try {
    new xpm.DataModel({ log, jsonPackage: { name: 'test', version: '1.0.0' } })
    t.fail('should have thrown')
  } catch (error) {
    t.type(error, xpm.ConfigurationError, 'is a ConfigurationError')
  }

  const json = {
    name: 'test-package',
    version: '1.2.3',
    xpack: { properties: { one: '1' } },
  }

  const xpmDataModel = new xpm.DataModel({
    log,
    jsonPackage: json as xpm.JsonXpmPackage,
  })

  // console.log(xpmDataModel)
  t.ok(
    xpmDataModel.substitutionsVariables,
    'has topLiquidSubstitutionsVariables'
  )
  t.ok(
    xpmDataModel.substitutionsVariables.package,
    'has topLiquidSubstitutionsVariables.package'
  )
  t.equal(
    xpmDataModel.substitutionsVariables.package?.version,
    '1.2.3',
    'package.version is 1.2.3'
  )

  t.ok(
    xpmDataModel.substitutionsVariables.properties,
    'has substitutionsVariables.properties'
  )
  t.equal(
    xpmDataModel.substitutionsVariables.properties.one,
    '1',
    'properties.one is 1'
  )

  const topActions = xpmDataModel.actions
  await topActions.initialise()

  t.ok(topActions, 'has topActions')
  t.equal(topActions.isEmpty, true, 'topActions is empty')
  const actionsNames = topActions.names
  t.ok(Array.isArray(actionsNames), 'topActions.names is array')
  t.equal(actionsNames.length, 0, 'topActions has 0 names')

  const buildConfigurations = xpmDataModel.buildConfigurations
  await buildConfigurations.initialise()

  t.ok(buildConfigurations, 'has buildConfigurations')
  t.equal(buildConfigurations.isEmpty, true, 'buildConfigurations is empty')
  const buildConfigurationsNames = buildConfigurations.names
  t.ok(
    Array.isArray(buildConfigurationsNames),
    'buildConfigurations.names is array'
  )
  t.equal(buildConfigurationsNames.length, 0, 'buildConfigurations has 0 names')
})

// ----------------------------------------------------------------------------

await t.test('DataModel - hidden configuration folder', async (t) => {
  const { buildConfigurations } = new xpm.DataModel({
    log,
    jsonPackage: {
      name: 'test',
      version: '1.0.0',
      xpack: { buildConfigurations: { base: { hidden: true } } },
    },
  })
  await buildConfigurations.initialise()
  const configuration = buildConfigurations.get('base')
  await configuration.initialise()

  try {
    t.fail(configuration.buildFolderRelativePath)
  } catch (error) {
    t.type(error, xpm.ConfigurationError, 'is a ConfigurationError')
    t.equal(
      (error as Error).message,
      'hidden build configuration "base" has no build folder',
      'explains the cause'
    )
  }
})
