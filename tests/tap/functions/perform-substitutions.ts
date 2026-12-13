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

import * as liquidjs from 'liquidjs'
import { Logger } from '@xpack/logger'

// ----------------------------------------------------------------------------

import * as xpm from '../../../src/index.js'
import { performSubstitutions } from '../../../src/functions/perform-substitutions.js'
import { performSubstitutionsHelper } from '../../helpers/index.js'

// ============================================================================

await t.test(
  'performSubstitutions - basic functionality',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      map: {
        one: '1',
        indirect: '{{ map.one }}',
      },
    }

    t.equal(
      await performSubstitutionsHelper('', substitutionsVariables),
      '',
      'empty remains empty'
    )
    t.equal(
      await performSubstitutionsHelper('abc', substitutionsVariables),
      'abc',
      'no changes'
    )
    t.equal(
      await performSubstitutionsHelper(
        '0{{ map.one }}2',
        substitutionsVariables
      ),
      '012',
      'one => 1'
    )
    t.equal(
      await performSubstitutionsHelper(
        '0{{ map.indirect }}2',
        substitutionsVariables
      ),
      '012',
      'indirect => 1'
    )

    t.end()
  }
)

await t.test(
  'performSubstitutions - filters cascade',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      configuration: {
        name: 'Debug',
      },
      map: {},
    }

    t.equal(
      await performSubstitutionsHelper(
        '{{ "build" | path_join: configuration.name | to_filename | downcase }}',
        substitutionsVariables
      ),
      path.join('build', 'debug'),
      'build | join'
    )

    t.end()
  }
)

await t.test(
  'performSubstitutions - arrays original',
  async (t): Promise<void> => {
    const engine = new liquidjs.Liquid()

    const substitutionsVariables = {
      name: 'n',
      version: '0.1.2',
      array: ['1', '2', '3'],
      one: ['10', '11'],
      two: ['20', '21'],
      compound: ['{{one}}', '{{two}}'],
    }

    const context = new liquidjs.Context(substitutionsVariables)

    const iteration = await engine.parseAndRender(
      '{% for item in array %}({{ item }}){% endfor %}',
      context
    )

    t.not(Array.isArray(iteration), 'iteration not an array')
    t.equal(iteration, '(1)(2)(3)', 'iteration')

    const array = await engine.parseAndRender('{{ array }}', context)

    t.not(Array.isArray(array), 'array is concatenated')
    t.equal(array, '123', 'array')

    const temp = await engine.parseAndRender('{{ compound }}', context)

    t.equal(temp, '{{one}}{{two}}', 'temp')

    const compound = await engine.parseAndRender(temp, context)

    t.not(Array.isArray(compound), 'compound is concatenated')
    t.equal(compound, '10112021', 'compound')

    t.end()
  }
)

await t.test(
  'performSubstitutions - arrays multi',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      map: {
        one: ['10', '11'],
        two: '20',
        compound: ['{{ map.one }}', '{{ map.two }}'],
      },
    }

    const one = await performSubstitutionsHelper(
      '{{ map.one }}',
      substitutionsVariables
    )

    t.not(Array.isArray(one), 'array one is concatenated')
    t.equal(one, '1011', 'array one')

    const compound = await performSubstitutionsHelper(
      '{{ map.compound }}',
      substitutionsVariables
    )

    t.not(Array.isArray(compound), 'compound is concatenated')
    t.equal(compound, '101120', 'compound')

    t.end()
  }
)

await t.test(
  'performSubstitutions - assign context',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      package: {
        xpack: {
          properties2: {
            valueWithParam: 'the {{ param }} value',
          },
        },
      },
    }

    const one = await performSubstitutionsHelper(
      "{% assign param = 'substituted' %}" +
        '{{ package.xpack.properties2.valueWithParam }}',
      substitutionsVariables
    )
    t.equal(one, 'the substituted value', 'assign substituted')

    t.end()
  }
)

await t.test(
  'performSubstitutions - error handling',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      map: {
        one: '1',
        indirect: '{{ map.one }}',
      },
    }

    await t.rejects(
      async () =>
        await performSubstitutionsHelper(
          '0{{ map.two }}2',
          substitutionsVariables
        ),
      {
        constructor: xpm.TemplateError,
        message: /undefined variable/,
      },
      'throws TemplateError for undefined variable'
    )

    t.end()
  }
)

await t.test(
  'performSubstitutions - substitutions',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      properties: {
        p1: ['1', '2'],
        p2: '{{ properties.p1 }}',
        p3: ['{{ properties.p1 | join_lines }}'],
        'native-gcc-releases': {
          // Integer-like keys are enumerated in ascending order.
          '15': {
            specifier: '15.2.0-1.1',
            platforms: 'linux-x64,linux-arm64,win32-x64',
          },
          '14': {
            specifier: '14.3.0-1.1',
            platforms: 'linux-x64,linux-arm64,win32-x64',
          },
        },
        'native-gcc-versions': [
          // Explicit descending order.
          '{{ properties.native-gcc-releases | keys | reverse | join_lines }}',
        ],
        'native-gcc-versions0': [
          '{{ "x" | concat: properties.native-gcc-versions | join_lines }}',
        ],

        'native-gcc-releases2': [
          {
            version: '15',
            specifier: '15.2.0-1.1',
            platforms: 'linux-x64,linux-arm64,win32-x64',
          },
          {
            version: '14',
            specifier: '14.3.0-1.1',
            platforms: 'linux-x64,linux-arm64,win32-x64',
          },
        ],
        'native-gcc-versions2': [
          '{{ properties.native-gcc-releases2 | map: "version" | join_lines }}',
        ],
        v14: '14',
      },
    }

    let substituted = await performSubstitutionsHelper(
      '{{ properties.p2 }}',
      substitutionsVariables
    )
    // console.log(substituted)
    t.equal(substituted, '12', 'properties.p2 is 12')

    substituted = await performSubstitutionsHelper(
      '{{ properties.p3 }}',
      substitutionsVariables
    )
    // console.log('p3', substituted)
    t.equal(substituted, '1' + os.EOL + '2', 'properties.p3 is 1\\n2')

    substituted = await performSubstitutionsHelper(
      '{% for item in properties.p3 %}({{ item }}){% endfor %}',
      substitutionsVariables
    )
    // console.log('for', substituted)
    t.equal(substituted, '(1' + os.EOL + '2)', 'for properties.p3 is (1\\n2)')

    substituted = await performSubstitutionsHelper(
      // '{% for item in properties.p3 | split_lines %}({{ item }}){% endfor %}',
      '{% assign x = properties.p3 | split_lines %}{% for item in x %}({{ item }}){% endfor %}',
      substitutionsVariables
    )
    // console.log('assign for', substituted)
    t.equal(substituted, '(1)(2)', 'assign for properties.p3 is (1)(2)')

    substituted = await performSubstitutionsHelper(
      '{{ properties.p1 | join_lines }}',
      substitutionsVariables
    )
    // console.log('p1 as array', substituted)
    t.equal(substituted, '1' + os.EOL + '2', 'properties.p1 as array')

    substituted = await performSubstitutionsHelper(
      '{{ properties.native-gcc-versions }}',
      substitutionsVariables
    )
    // console.log('native-gcc-versions', substituted)
    t.equal(
      substituted,
      '15' + os.EOL + '14',
      'properties.native-gcc-versions is 15\\n14'
    )

    substituted = await performSubstitutionsHelper(
      '{{ properties.native-gcc-versions0 }}',
      substitutionsVariables
    )
    // console.log('native-gcc-versions0', substituted)
    t.equal(
      substituted,
      'x' + os.EOL + '15' + os.EOL + '14',
      'properties.native-gcc-versions0 is x\\n15\\n14'
    )

    substituted = await performSubstitutionsHelper(
      '{{ properties.native-gcc-versions2 }}',
      substitutionsVariables
    )
    // console.log('native-gcc-versions2', substituted)
    t.equal(
      substituted,
      '15' + os.EOL + '14',
      'properties.native-gcc-versions2 is 15\\n14'
    )

    substituted = await performSubstitutionsHelper(
      '{{ properties.native-gcc-releases2 | find: "version", properties.v14 | map: "specifier" }}',
      substitutionsVariables
    )
    // console.log('specifier', substituted)
    t.equal(substituted, '14.3.0-1.1', 'specifier is 14.3.0-1.1')

    t.end()
  }
)

// ----------------------------------------------------------------------------

await t.test('external data is not evaluated', async (t): Promise<void> => {
  const variables = {
    env: { T: '{{ package.name }}' },
    package: {
      name: 'pk',
      description: '{% if %}',
      repository: { url: '{{ a }}' },
      private: true,
      keywords: ['{{ package.name }}'],
      xpack: { properties: { p: '{{ package.name }}' } },
    },
    properties: {
      fromEnv: '{{ env.T }}',
      nested: { list: [{ k: '{{ package.name }}' }] },
      literal: '{% raw %}{{ os.platform }}{% endraw %}',
    },
  }

  const expect = async (input: string, output: string): Promise<void> => {
    t.equal(await performSubstitutionsHelper(input, variables), output, input)
  }

  await expect('{{ env.T }}', '{{ package.name }}')
  await expect('{{ properties.fromEnv }}', '{{ package.name }}')
  await expect('{{ package.description }}', '{% if %}')
  await expect('{{ package.keywords }}', '{{ package.name }}')
  await expect('{{ package.repository.url }}', '{{ a }}')
  await expect('{% raw %}{{ a }}{% endraw %}', '{{ a }}')
  await expect('{{ properties.literal }}', '{{ os.platform }}')

  // The xpack section of package.json still contains templates.
  await expect('{{ package.xpack.properties.p }}', 'pk')
  await expect('{{ properties.nested.list[0].k }}', 'pk')

  t.equal(
    await performSubstitutionsHelper('{{ 1 }}', { package: undefined }),
    '1',
    'without package'
  )
})

await t.test('raw is unchanged outside substitutions', async (t) => {
  const engine = new xpm.LiquidEngine()

  t.equal(
    await engine.parseAndRender('{% raw %}{{ a }}{% endraw %}', {}),
    '{{ a }}',
    'braces are not masked'
  )
})

await t.test('the environment is not copied', async (t): Promise<void> => {
  // Like process.env on Windows, ignore the case of the names.
  const find = (target: Record<string, string>, key: string | symbol) =>
    Object.keys(target).find(
      (name) => name.toLowerCase() === String(key).toLowerCase()
    ) ?? String(key)
  const env = new Proxy<Record<string, string>>(
    { Path: '{{ a }}' },
    {
      get: (target, key) => target[find(target, key)],
      getOwnPropertyDescriptor: (target, key) =>
        Object.getOwnPropertyDescriptor(target, find(target, key)),
    }
  )

  t.equal(
    await performSubstitutionsHelper('{{ env.PATH }}', { env }),
    '{{ a }}',
    'found with another case, and not evaluated'
  )
  t.equal(
    await performSubstitutionsHelper('{{ env | json }}', { env }),
    '{"Path":"{{ a }}"}',
    'all the values are protected'
  )
  t.equal(
    await performSubstitutionsHelper('{{ 1 }}', { env: undefined }),
    '1',
    'without environment'
  )
})

// ----------------------------------------------------------------------------

await t.test('performSubstitutions - runaway templates', async (t) => {
  const substitute = async (
    input: string,
    options: liquidjs.LiquidOptions = {}
  ): Promise<string> =>
    await performSubstitutions({
      engine: new xpm.LiquidEngine({ options }),
      input,
      substitutionsVariables: { properties: {} } as never,
      log: new Logger({ level: 'silent' }),
    })

  await t.rejects(
    substitute('{% for i in (1..5000000) %}x{% endfor %}'),
    { constructor: xpm.TemplateError, message: /memory alloc limit/ },
    'a huge range is refused before the loop runs'
  )
  await t.rejects(
    substitute(
      '{% for i in (1..1000) %}{% for j in (1..900) %}{% endfor %}' +
        '{% endfor %}',
      { renderLimit: 10 }
    ),
    { constructor: xpm.TemplateError, message: /template render limit/ },
    'a slow render is stopped'
  )
  t.equal(
    await substitute('{% for i in (1..3) %}x{% endfor %}'),
    'xxx',
    'ordinary loops are not affected'
  )

  const engine = new xpm.LiquidEngine()
  t.equal(engine.options.renderLimit, 1000)
  t.equal(engine.options.memoryLimit, 1_000_000)
})
