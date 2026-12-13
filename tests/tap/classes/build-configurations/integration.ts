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
// import * as path from 'node:path'
import assert from 'node:assert'

// ----------------------------------------------------------------------------

// https://www.npmjs.com/package/tap
import t from 'tap'

// import { Logger } from '@xpack/logger'

// ----------------------------------------------------------------------------

import * as xpm from '../../../../src/index.js'
import { log, testIdempotentInitialisation } from '../../../helpers/index.js'

// ============================================================================

// const engine = new xpm.LiquidEngine()
// const log = new Logger({ level: 'info' })

// ----------------------------------------------------------------------------

await t.test(
  'BuildConfigurations - configurations',
  async (t): Promise<void> => {
    const json: xpm.JsonXpmPackage = {
      name: 'test',
      version: '1.2.3',
      xpack: {
        properties: {
          p1: '1',
          p2: '2',
        },
        buildConfigurations: {
          alfa: {
            dependencies: {
              dep1: '^1.0.0',
              dep2: { specifier: '^2.0.0', local: 'link' },
            },
            devDependencies: {
              ddep1: '^10.0.0',
              ddep2: { specifier: '^20.0.0', local: 'copy', platforms: 'any' },
            },
            properties: { p2: '2a' },
            actions: {
              one: 'echo {{ properties.p1 }} command',
              two: 'echo {{ properties.p2 }} command',
            },
          },
        },
      },
    }

    const xpmDataModel = new xpm.DataModel({
      log,
      jsonPackage: json,
    })

    const buildConfigurations = xpmDataModel.buildConfigurations
    t.ok(buildConfigurations, 'has buildConfigurations')

    // console.log(buildConfigurations.substitutionsVariables.properties)
    assert(json.xpack?.properties, 'json.xpack.properties is defined')
    t.equal(
      Object.keys(buildConfigurations.substitutionsVariables.properties).length,
      Object.keys(json.xpack.properties).length,
      'properties length matches'
    )

    t.equal(
      buildConfigurations.substitutionsVariables.properties.p1,
      '1',
      'properties.p1 is 1'
    )

    // -----

    await testIdempotentInitialisation(
      t,
      buildConfigurations,
      'buildConfigurations'
    )

    const buildConfigurationsNames = buildConfigurations.names
    t.equal(
      buildConfigurationsNames.length,
      Object.keys(json.xpack!.buildConfigurations!).length,
      'buildConfigurations has' + buildConfigurationsNames.length + 'names'
    )

    // -----

    t.equal(
      buildConfigurationsNames[0],
      'alfa',
      'buildConfigurations names[0] is "alfa"'
    )

    t.equal(
      buildConfigurations.hasJson('alfa'),
      true,
      'hasJson("alfa") is true'
    )
    t.ok(buildConfigurations.getJson('alfa'), 'getJson("alfa")')
    t.equal(
      buildConfigurations.getJsonName('alfa'),
      'alfa',
      'getJsonName("alfa") is "alfa"'
    )

    t.equal(
      buildConfigurations.isHidden('alfa'),
      false,
      'isHidden("alfa") is false'
    )

    t.ok(
      buildConfigurations.has('alfa'),
      'buildConfigurations has configuration "alfa"'
    )

    const buildConfiguration = buildConfigurations.get('alfa')
    t.ok(buildConfiguration, 'buildConfigurationsNames.get("alfa")')

    t.equal(
      buildConfiguration.parentBuildConfigurations,
      buildConfigurations,
      'parentBuildConfigurations'
    )
    t.equal(buildConfiguration.name, 'alfa', 'buildConfigurationName is "alfa"')

    await buildConfiguration.initialise()

    // console.log(buildConfiguration.dependenciesMap)
    t.equal(
      Object.keys(buildConfiguration.dependencies).length,
      Object.keys(
        (
          json.xpack!.buildConfigurations!
            .alfa! as xpm.JsonBuildConfigurationContent
        ).dependencies!
      ).length,
      'dependencies length matches'
    )
    t.equal(
      buildConfiguration.dependencies['dep1'],
      '^1.0.0',
      'dependency dep1 matches'
    )
    // console.log(buildConfiguration.devDependenciesMap)
    t.equal(
      Object.keys(buildConfiguration.devDependencies).length,
      Object.keys(
        (
          json.xpack!.buildConfigurations!
            .alfa! as xpm.JsonBuildConfigurationContent
        ).devDependencies!
      ).length,
      'devDependencies length matches'
    )
    t.equal(
      buildConfiguration.devDependencies['ddep1'],
      '^10.0.0',
      'devDependency ddep1 matches'
    )

    const actions = buildConfiguration.actions
    t.ok(actions, 'has actions')

    await testIdempotentInitialisation(t, actions, 'actions')

    t.equal(actions.isEmpty, false, 'actions is not empty after init')

    const actionsNames = actions.names
    t.equal(actionsNames.length, 2, 'actions has 2 names')

    // -----

    t.equal(actionsNames[0], 'one', 'actions names[0] is "one"')
    t.ok(actions.has('one'), 'actions has action "one"')

    const actionOne = actions.get('one')
    t.ok(actionOne, 'actions.get("one")')

    t.equal(actionOne.parentActions, actions, 'parentActions')
    t.equal(actionOne.name, 'one', 'name is "one"')

    t.equal(
      actionOne.jsonAction,
      'echo {{ properties.p1 }} command',
      'jsonAction'
    )

    await testIdempotentInitialisation(t, actionOne, 'actionOne')

    let commands = actionOne.commands
    // console.log(commands)
    t.equal(commands.length, 1, 'actionOne has 1 command')
    t.equal(commands[0], 'echo 1 command', 'command is as expected')

    const actionTwo = actions.get('two')
    t.ok(actionTwo, 'actions.get("two")')

    await testIdempotentInitialisation(t, actionTwo, 'actionTwo')

    commands = actionTwo.commands
    t.equal(commands.length, 1, 'actionTwo has 1 command')
    t.equal(commands[0], 'echo 2a command', 'command is as expected')

    // -----
  }
)

// ----------------------------------------------------------------------------

await t.test(
  'BuildConfigurations - origin of configurations and actions',
  async (t): Promise<void> => {
    const template = (matrix: string, value: string) => ({
      matrix: { [matrix]: [value] },
      template: 'echo',
    })
    const jsonPackage = {
      name: 'p',
      version: '1.0.0',
      xpack: {
        actions: { top: 'echo', 't-{{ matrix.a }}': template('a', '1') },
        buildConfigurations: {
          base: { actions: { inherited: 'echo', both: 'echo' } },
          other: { actions: { both: 'echo' } },
          plain: {
            inherits: ['base', 'other'],
            actions: { own: 'echo', 'm-{{ matrix.b }}': template('b', '2') },
          },
          'gen-{{ matrix.p }}': {
            matrix: { p: ['x'] },
            template: {
              inherits: 'base',
              actions: {
                'a-{{ matrix.p }}': 'echo',
                'n-{{ matrix.c }}': template('c', '3'),
              },
            },
          },
          grandchild: { inherits: 'gen-x' },
        },
      },
    }
    const model = new xpm.DataModel({ log, jsonPackage })
    await model.actions.initialise()
    await model.buildConfigurations.initialise()

    const at = (jsonPath: readonly string[]): unknown =>
      jsonPath.reduce<unknown>(
        (node, key) => (node as Record<string, unknown> | undefined)?.[key],
        jsonPackage
      )

    const top = ['xpack', 'actions']
    t.same(model.actions.get('top').origin, [...top, 'top'])
    t.same(model.actions.get('t-1').origin, [...top, 't-{{ matrix.a }}'])

    const configurations = ['xpack', 'buildConfigurations']
    const base = [...configurations, 'base', 'actions']
    const own = [...configurations, 'plain', 'actions']
    const gen = [...configurations, 'gen-{{ matrix.p }}']
    const generated = [...gen, 'template', 'actions']
    const expected: Record<string, Record<string, string[]>> = {
      plain: {
        inherited: [...base, 'inherited'],
        both: [...configurations, 'other', 'actions', 'both'],
        own: [...own, 'own'],
        'm-2': [...own, 'm-{{ matrix.b }}'],
      },
      'gen-x': {
        inherited: [...base, 'inherited'],
        'a-x': [...generated, 'a-{{ matrix.p }}'],
        'n-3': [...generated, 'n-{{ matrix.c }}'],
      },
      grandchild: {
        inherited: [...base, 'inherited'],
        'a-x': [...generated, 'a-{{ matrix.p }}'],
      },
    }

    // An action constructed directly has no definition in the file.
    const direct = new xpm.Action({
      actionName: 'direct',
      jsonAction: 'echo',
      parentActions: model.actions,
    })
    t.equal(direct.originalName, 'direct')
    t.same(direct.origin, [])

    // Available before initialise().
    t.same(model.buildConfigurations.get('gen-x').origin, gen)

    // Direct and generated items have the names written in the file.
    t.equal(model.actions.get('top').originalName, 'top')
    t.equal(model.actions.get('t-1').originalName, 't-{{ matrix.a }}')
    t.equal(model.buildConfigurations.get('plain').originalName, 'plain')
    t.equal(
      model.buildConfigurations.get('gen-x').originalName,
      'gen-{{ matrix.p }}'
    )

    for (const [name, actions] of Object.entries(expected)) {
      const configuration = model.buildConfigurations.get(name)
      await configuration.initialise()
      await configuration.actions.initialise()
      t.ok(at(configuration.origin), `${name} is in the file`)

      for (const [actionName, origin] of Object.entries(actions)) {
        const action = configuration.actions.get(actionName)
        t.same(action.origin, origin, `${name} ${actionName}`)
        t.equal(action.originalName, origin.at(-1))
        t.ok(at(action.origin), `${name} ${actionName} is in the file`)
      }
    }
  }
)

await t.test(
  'BuildConfigurations - action names of template configurations',
  async (t): Promise<void> => {
    const configurationWith = async (actions: Record<string, string>) => {
      const jsonPackage = {
        name: 'p',
        version: '1.0.0',
        xpack: {
          buildConfigurations: {
            'gen-{{ matrix.p }}': {
              matrix: { p: ['x'] },
              template: { actions },
            },
          },
        },
      }
      const model = new xpm.DataModel({ log, jsonPackage })
      await model.buildConfigurations.initialise()
      const configuration = model.buildConfigurations.get('gen-x')
      await configuration.initialise()
      return configuration
    }

    const duplicate = await configurationWith({
      'a-x': 'echo',
      'a-{{ matrix.p }}': 'echo',
    })
    await t.rejects(duplicate.actions.initialise(), {
      message: /action name "a-x" already defined/,
    })

    const wrong = await configurationWith({ 'a-{{ matrix.q }}': 'echo' })
    await t.rejects(wrong.actions.initialise(), {
      message: /in action "a-\{\{ matrix.q \}\}"/,
    })
  }
)

// ----------------------------------------------------------------------------

await t.test(
  'BuildConfigurations - concurrent initialisations',
  async (t): Promise<void> => {
    const shared = {
      g: { properties: { v: '1' } },
      b: { inherits: 'g' },
      a: { inherits: 'b' },
      c: { inherits: 'b' },
    }
    const load = (
      buildConfigurations: xpm.JsonBuildConfigurations
    ): xpm.DataModel =>
      new xpm.DataModel({
        log,
        jsonPackage: {
          name: 'p',
          version: '1.0.0',
          xpack: {
            actions: {
              plain: 'echo',
              't-{{ matrix.p }}': { matrix: { p: ['x'] }, template: 'echo' },
            },
            buildConfigurations,
          },
        },
      })

    for (const names of [
      ['a', 'a'],
      ['a', 'c'],
      ['a', 'b'],
    ]) {
      const { buildConfigurations } = load(shared)
      await buildConfigurations.initialise()
      const configurations = names.map((n) => buildConfigurations.get(n))
      await Promise.all(configurations.map((c) => c.initialise()))
      for (const configuration of configurations) {
        t.equal(configuration.properties.v, '1', names.join(' and '))
      }
    }

    // A real cycle is still reported, without a deadlock.
    const cycle = load({ x: { inherits: 'y' }, y: { inherits: 'x' } })
    await cycle.buildConfigurations.initialise()
    const results = await Promise.allSettled(
      ['x', 'y'].map((n) => cycle.buildConfigurations.get(n).initialise())
    )
    for (const result of results) {
      t.match((result as PromiseRejectedResult).reason, {
        message: /circular reference/,
      })
    }

    const model = load(shared)
    for (const collection of [model.actions, model.buildConfigurations]) {
      t.same(
        await Promise.all([collection.initialise(), collection.initialise()]),
        [true, false]
      )
    }

    // A retry after a failure reports the same error.
    const colliding = load({
      plain: {},
      'c-{{ matrix.os }}': {
        matrix: { os: ['x'], arch: ['p', 'q'] },
        template: {},
      },
    })
    for (let attempt = 0; attempt < 2; attempt++) {
      await t.rejects(colliding.buildConfigurations.initialise(), {
        message: /duplicate name "c-x"/,
      })
    }
  }
)
