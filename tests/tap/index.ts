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

// https://www.npmjs.com/package/tap
import t from 'tap'

// ----------------------------------------------------------------------------

import * as xpm from '../../src/index.js'

// ============================================================================

await t.test('public API', async (t): Promise<void> => {
  t.strictSame(
    Object.keys(xpm).sort(),
    [
      'Action',
      'Actions',
      'BuildConfiguration',
      'BuildConfigurations',
      'ConfigurationError',
      'DataModel',
      'InitTemplateBase',
      'InputError',
      'JsonSyntaxError',
      'LiquidEngine',
      'OutputError',
      'Package',
      'PlatformDetector',
      'Policies',
      'PrerequisitesError',
      'TemplateError',
      'chmodRecursively',
      'getPlatformKey',
      'isObject',
      'isString',
    ],
    'exports exactly the listed values'
  )
})
