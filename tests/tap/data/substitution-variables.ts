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

import * as os from 'node:os'
import * as path from 'node:path'

// https://www.npmjs.com/package/tap
import t from 'tap'

// ----------------------------------------------------------------------------

import * as xpm from '../../../src/index.js'
import {
  createSubstitutionsVariables,
  liquidSubstitutionsVariablesBase,
} from '../../../src/data/substitutions-variables.js'
import { log } from '../../helpers/index.js'

// ============================================================================

t.test(
  'liquidSubstitutionsVariablesBase - substitution variables',
  (t): void => {
    const sv = liquidSubstitutionsVariablesBase

    t.equal(
      Object.keys(sv.env).length,
      Object.keys(process.env).length,
      'env keys count'
    )
    t.equal(sv.env.PATH, process.env.PATH, 'env PATH variable')

    t.equal(sv.os.EOL, os.EOL, 'os.EOL variable')
    t.equal(sv.os.arch, os.arch(), 'os.arch variable')
    t.equal(
      Object.keys(sv.os.constants.signals).length,
      Object.keys(os.constants.signals).length,
      'os.constants.signals keys count'
    )
    t.equal(
      Object.keys(sv.os.constants.errno).length,
      Object.keys(os.constants.errno).length,
      'os.constants.errno keys count'
    )
    t.equal(sv.os.cpus.length, os.cpus().length, 'os.cpus length')
    t.equal(sv.os.endianness, os.endianness(), 'os.endianness variable')
    t.equal(sv.os.homedir, os.homedir(), 'os.homedir variable')
    t.equal(sv.os.hostname, os.hostname(), 'os.hostname variable')
    t.equal(sv.os.platform, os.platform(), 'os.platform variable')
    t.equal(sv.os.release, os.release(), 'os.release variable')
    t.equal(sv.os.tmpdir, os.tmpdir(), 'os.tmpdir variable')
    t.equal(sv.os.type, os.type(), 'os.type variable')
    t.equal(sv.os.version, os.version(), 'os.version variable')

    t.equal(sv.path.delimiter, path.delimiter, 'path.delimiter variable')
    t.equal(sv.path.sep, path.sep, 'path.sep variable')
    t.equal(
      sv.path.win32.delimiter,
      path.win32.delimiter,
      'path.win32.delimiter variable'
    )
    t.equal(sv.path.win32.sep, path.win32.sep, 'path.win32.sep variable')
    t.equal(
      sv.path.posix.delimiter,
      path.posix.delimiter,
      'path.posix.delimiter variable'
    )
    t.equal(sv.path.posix.sep, path.posix.sep, 'path.posix.sep variable')

    t.end()
  }
)

// ----------------------------------------------------------------------------

await t.test('createSubstitutionsVariables - copies', (t) => {
  const base = liquidSubstitutionsVariablesBase
  const sv = createSubstitutionsVariables()

  t.equal(sv.env, process.env, 'the environment is not copied')
  t.same(sv.os, base.os)
  t.strictSame(sv.path, base.path)
  t.not(sv.os, base.os)
  t.not(sv.path.posix, base.path.posix)
  t.not(sv.properties, base.properties)
  t.end()
})

await t.test('data models do not share variables', (t) => {
  const create = (): xpm.DataModel =>
    new xpm.DataModel({
      log,
      jsonPackage: { name: 'a', version: '1.0.0', xpack: {} },
    })
  const first = create()
  const second = create()

  first.substitutionsVariables.properties.leak = 'yes'
  first.substitutionsVariables.os.platform = 'aix'
  first.substitutionsVariables.path.posix.sep = 'other'

  for (const variables of [
    second.substitutionsVariables,
    liquidSubstitutionsVariablesBase,
  ]) {
    t.equal(variables.properties.leak, undefined)
    t.equal(variables.os.platform, process.platform)
    t.equal(variables.path.posix.sep, '/')
  }
  t.end()
})
