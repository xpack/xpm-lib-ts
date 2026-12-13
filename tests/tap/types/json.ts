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

// The checks of the types are done by the compiler, with `compile-tests`;
// a `@ts-expect-error` line which no longer fails is reported as an error.

// https://www.npmjs.com/package/tap
import t from 'tap'

// ----------------------------------------------------------------------------

import * as xpm from '../../../src/index.js'

// ============================================================================

await t.test('types - build configuration keys', (t) => {
  const known: xpm.JsonBuildConfigurationContent = {
    inherits: ['a'],
    hidden: true,
    $comment: 'comments are accepted',
  }
  // @ts-expect-error -- misspelt inherits
  const misspeltInherits: xpm.JsonBuildConfigurationContent = { inherts: [] }
  // @ts-expect-error -- misspelt hidden
  const misspeltHidden: xpm.JsonBuildConfigurationContent = { hiden: true }

  t.ok(known)
  t.ok(misspeltInherits)
  t.ok(misspeltHidden)
  t.end()
})

await t.test('types - unknown values', (t) => {
  const properties: xpm.JsonProperties = { p: 'x' }
  // @ts-expect-error -- the type of a value must be checked before use
  const length: number = properties.p.length

  t.equal(length, 1)
  t.end()
})

await t.test('types - substitution variables', (t) => {
  const variables = {} as xpm.LiquidSubstitutionsVariables
  variables.properties = { n: 1, b: true, z: null }

  const check = (): void => {
    // @ts-expect-error -- a property is not necessarily a string
    const property: string = variables.properties.n
    // @ts-expect-error -- package is typed, not any
    const name: number = variables.package.name
    // @ts-expect-error -- the extra keys of configuration are unknown
    const value: string = variables.configuration.other
    t.ok([property, name, value])
  }

  t.ok(check)
  t.end()
})

await t.test('types - members set only by the library', (t) => {
  const configuration = {} as xpm.BuildConfiguration
  const policies = {} as xpm.Policies
  const action = {} as xpm.Action
  const xpmPackage = {} as xpm.Package
  const template = {} as xpm.InitTemplateBase

  const check = (): void => {
    // @ts-expect-error -- read only
    configuration.properties = {}
    // @ts-expect-error -- read only
    configuration.dependencies = {}
    // @ts-expect-error -- read only
    configuration.devDependencies = {}
    // @ts-expect-error -- read only
    configuration.jsonBuildConfiguration = {}
    // @ts-expect-error -- read only
    configuration.isTemplate = true
    // @ts-expect-error -- read only
    policies.shareNpmDependencies = true
    // @ts-expect-error -- read only
    policies.minVersion = '1.0.0'
    // @ts-expect-error -- read only
    configuration.properties.name = 'value'
    // @ts-expect-error -- read only
    configuration.dependencies.name = '1.0.0'
    // @ts-expect-error -- read only
    configuration.devDependencies.name = '1.0.0'
    // @ts-expect-error -- read only
    action.matrixParameters.name = 'value'
    // @ts-expect-error -- read only
    xpmPackage.packageFolderPath = '/'
    // @ts-expect-error -- read only
    template.policies = policies
    // @ts-expect-error -- read only
    template.substitutionsVariables = {} as NonNullable<
      typeof template.substitutionsVariables
    >
    // @ts-expect-error -- read only
    template.isInteractive = true
  }

  t.ok(check)
  t.end()
})
