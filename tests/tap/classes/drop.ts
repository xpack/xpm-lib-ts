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

// ----------------------------------------------------------------------------

// https://www.npmjs.com/package/tap
import t from 'tap'

// ----------------------------------------------------------------------------

import * as xpm from '../../../src/index.js'
import { log, performSubstitutionsHelper } from '../../helpers/index.js'

// ============================================================================

await t.test(
  'LiquidPropertiesDrop - basic functionality',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      properties: {
        one: '1',
        indirect: '{{ properties.one }}',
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
        '0{{ properties.one }}2',
        substitutionsVariables
      ),
      '012',
      'one => 1'
    )
    t.equal(
      await performSubstitutionsHelper(
        '0{{ properties.indirect }}2',
        substitutionsVariables
      ),
      '012',
      'indirect => 1'
    )
  }
)

await t.test('LiquidPropertiesDrop - arrays', async (t): Promise<void> => {
  const substitutionsVariables = {
    properties: {
      one: ['10', '11'],
      two: '20',
      compound: ['{{ properties.one }}', '{{ properties.two }}'],
    },
  }

  const one = await performSubstitutionsHelper(
    '{{ properties.one }}',
    substitutionsVariables
  )

  t.not(Array.isArray(one), 'array one is concatenated')
  t.equal(one, '1011', 'array one ')

  const compound = await performSubstitutionsHelper(
    '{{ properties.compound }}',
    substitutionsVariables
  )

  t.not(Array.isArray(compound), 'compound is concatenated')
  t.equal(compound, '101120', 'compound ')
})

await t.test('LiquidPropertiesDrop - object', async (t): Promise<void> => {
  const substitutionsVariables = {
    properties: {
      map: {
        one: '1',
        two: '2',
      },
    },
  }

  const one = await performSubstitutionsHelper(
    '{{ properties.map.one }}',
    substitutionsVariables
  )

  t.equal(one, '1', 'array one')

  const subst = await performSubstitutionsHelper(
    '{{ properties.map | keys | size }}',
    substitutionsVariables
  )

  t.equal(subst, '2', 'subst')
})

await t.test('LiquidPropertiesDrop - context', async (t): Promise<void> => {
  const substitutionsVariables = {
    properties: {
      valueWithParam: 'the {{ param }} value',
    },
  }

  const one = await performSubstitutionsHelper(
    "{% assign param = 'substituted' %}{{ properties.valueWithParam }}",
    substitutionsVariables
  )
  t.equal(one, 'the substituted value', 'substituted')

  const two = await performSubstitutionsHelper(
    "{% assign param = 'one' %}{{ properties.valueWithParam }}" +
      " {% assign param = 'two' %}{{ properties.valueWithParam }}",
    substitutionsVariables
  )
  t.equal(two, 'the one value the two value', 'substituted')
})

await t.test(
  'LiquidPropertiesDrop - context missing',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      properties: {
        other: null,
      },
    }

    await t.rejects(
      async () =>
        await performSubstitutionsHelper(
          '{{ properties.valueWithParam }}',
          substitutionsVariables
        ),
      {
        constructor: xpm.TemplateError,
        message: /not defined/,
      },
      'throws TemplateError for undefined property with parameter'
    )

    t.equal(
      await performSubstitutionsHelper(
        'a{{ properties.other }}b',
        substitutionsVariables
      ),
      'ab',
      'null property renders as empty'
    )
  }
)

// ----------------------------------------------------------------------------

await t.test(
  'LiquidMatrixDrop - basic functionality',
  async (t): Promise<void> => {
    const substitutionsVariables = {
      matrix: {
        one: '1',
        indirect: '{{ matrix.one }}',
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
        '0{{ matrix.one }}2',
        substitutionsVariables
      ),
      '012',
      'one => 1'
    )
    t.equal(
      await performSubstitutionsHelper(
        '0{{ matrix.indirect }}2',
        substitutionsVariables
      ),
      '012',
      'indirect => 1'
    )
  }
)

await t.test('LiquidMatrixDrop - arrays', async (t): Promise<void> => {
  const substitutionsVariables = {
    matrix: {
      one: ['10', '11'],
      two: '20',
      compound: ['{{ matrix.one }}', '{{ matrix.two }}'],
    },
  }

  const one = await performSubstitutionsHelper(
    '{{ matrix.one }}',
    substitutionsVariables
  )

  t.not(Array.isArray(one), 'array one is concatenated')
  t.equal(one, '1011', 'array one ')

  const compound = await performSubstitutionsHelper(
    '{{ matrix.compound }}',
    substitutionsVariables
  )

  t.not(Array.isArray(compound), 'compound is concatenated')
  t.equal(compound, '101120', 'compound ')
})

await t.test('LiquidMatrixDrop - object', async (t): Promise<void> => {
  const substitutionsVariables = {
    matrix: {
      map: {
        one: '1',
        two: '2',
      },
    },
  }

  const one = await performSubstitutionsHelper(
    '{{ matrix.map.one }}',
    substitutionsVariables
  )

  t.equal(one, '1', 'array one')

  const subst = await performSubstitutionsHelper(
    '{{ matrix.map | keys | size }}',
    substitutionsVariables
  )

  t.equal(subst, '2', 'subst')
})

await t.test('LiquidMatrixDrop - context', async (t): Promise<void> => {
  const substitutionsVariables = {
    matrix: {
      valueWithParam: 'the {{ param }} value',
    },
  }

  const one = await performSubstitutionsHelper(
    "{% assign param = 'substituted' %}{{ matrix.valueWithParam }}",
    substitutionsVariables
  )
  t.equal(one, 'the substituted value', 'substituted')

  const two = await performSubstitutionsHelper(
    "{% assign param = 'one' %}{{ matrix.valueWithParam }}" +
      " {% assign param = 'two' %}{{ matrix.valueWithParam }}",
    substitutionsVariables
  )
  t.equal(two, 'the one value the two value', 'substituted')
})

await t.test('LiquidMatrixDrop - context missing', async (t): Promise<void> => {
  const substitutionsVariables = {
    matrix: {
      other: null,
    },
  }

  await t.rejects(
    async () =>
      await performSubstitutionsHelper(
        '{{ matrix.valueWithParam }}',
        substitutionsVariables
      ),
    {
      constructor: xpm.TemplateError,
      message: /not defined/,
    },
    'throws TemplateError for undefined matrix key with parameter'
  )

  await t.rejects(
    async () =>
      await performSubstitutionsHelper(
        'a{{ matrix.other }}b',
        substitutionsVariables
      ),
    {
      constructor: xpm.TemplateError,
      message: /"matrix.other" is null/,
    },
    'throws TemplateError when accessing null matrix value'
  )
})

// ----------------------------------------------------------------------------

// ----------------------------------------------------------------------------

await t.test(
  'LiquidPropertiesDrop - numbers, booleans, and null',
  async (t): Promise<void> => {
    const model = new xpm.DataModel({
      log,
      jsonPackage: {
        name: 'p',
        version: '1.0.0',
        xpack: {
          properties: { one: 1, zero: 0, yes: true, no: false, none: null },
        },
      },
    })

    const substitute = async (input: string): Promise<string> =>
      await performSubstitutionsHelper(input, {
        properties: model.substitutionsVariables.properties,
      })

    for (const [name, expected] of [
      ['one', '1'],
      ['zero', '0'],
      ['yes', 'true'],
      ['no', 'false'],
      ['none', ''],
    ]) {
      t.equal(
        await substitute(`{{ properties.${String(name)} }}`),
        expected,
        `renders ${String(name)}`
      )
    }

    t.equal(
      await substitute('{{ properties.one | plus: 2 }}'),
      '3',
      'number filter'
    )
    for (const name of ['no', 'none']) {
      t.equal(
        await substitute(`{% if properties.${name} %}a{% else %}b{% endif %}`),
        'b',
        `${name} is false`
      )
    }
  }
)

await t.test('circular references', async (t): Promise<void> => {
  const substitutionsVariables = {
    properties: {
      self: '{{ properties.self }}',
      a: '{{ properties.b }}',
      b: '{{ properties.a }}',
      entry: 'x {{ properties.a }}',
      viaArray: ['{% if true %}', '{{ properties.viaArray }}', '{% endif %}'],
      viaMatrix: '{{ matrix.m }}',
      one: '1',
      twice: '{{ properties.one }}{{ properties.one }}',
      thrice: '{{ properties.twice }}{{ properties.one }}',
    },
    matrix: {
      m: '{{ properties.viaMatrix }}',
      n: '{{ matrix.n }}',
    },
  }

  const rejects = async (input: string, chain: string): Promise<void> => {
    try {
      await performSubstitutionsHelper(input, substitutionsVariables)
      t.fail(`${input} did not fail`)
    } catch (error) {
      t.ok(error instanceof xpm.TemplateError, `${input} is a TemplateError`)
      t.equal(
        (error as Error).message,
        `circular reference: ${chain}`,
        `${input} shows the chain`
      )
    }
  }

  await rejects('{{ properties.self }}', 'properties.self -> properties.self')
  await rejects(
    '{{ properties.entry }}',
    'properties.a -> properties.b -> properties.a'
  )
  await rejects(
    '{{ properties.viaArray }}',
    'properties.viaArray -> properties.viaArray'
  )
  await rejects(
    '{{ properties.viaMatrix }}',
    'properties.viaMatrix -> matrix.m -> properties.viaMatrix'
  )
  await rejects('{{ matrix.n }}', 'matrix.n -> matrix.n')

  t.equal(
    await performSubstitutionsHelper(
      '{{ properties.thrice }} {{ properties.thrice }}',
      substitutionsVariables
    ),
    '111 111',
    'repeated use is not a cycle'
  )
})

await t.test('arrays with templates', async (t): Promise<void> => {
  const substitutionsVariables = {
    properties: {
      one: '1',
      plain: ['x', 'y'],
      templated: ['x', '{{ properties.one }}'],
      lines: ['{{ properties.plain | join_lines }}'],
      block: ['{% for v in properties.plain %}', '{{ v }}', '{% endfor %}'],
    },
    matrix: { list: ['{{ properties.one }}', 'z'] },
  }

  const expect = async (input: string, output: string): Promise<void> => {
    t.equal(
      await performSubstitutionsHelper(input, substitutionsVariables),
      output,
      input
    )
  }

  await expect("{{ properties.templated | join: ',' }}", 'x,1')
  await expect('{{ properties.templated.size }}', '2')
  await expect('{{ properties.templated }}', 'x1')
  await expect("{{ matrix.list | join: ',' }}", '1,z')
  await expect(
    '{% assign l = properties.lines | split_lines %}{{ l | join: "," }}',
    'x,y'
  )
  await expect('{{ properties.block }}', 'xy')
})

await t.test('inherited and member names', async (t): Promise<void> => {
  const names = [
    'constructor',
    'toString',
    'valueOf',
    'hasOwnProperty',
    '_log',
    '_engine',
  ]
  const defined = Object.fromEntries(names.map((name) => [name, `v-${name}`]))

  for (const name of names) {
    for (const group of ['properties', 'matrix']) {
      const input = `{{ ${group}.${name} }}`
      t.equal(
        await performSubstitutionsHelper(input, {
          properties: defined,
          matrix: defined,
        }),
        `v-${name}`,
        `${input} defined`
      )
      await t.rejects(
        performSubstitutionsHelper(input, {
          properties: { z: '1' },
          matrix: { z: '1' },
        }),
        { message: new RegExp(`"${group}.${name}" not defined`) },
        `${input} not defined`
      )
    }
  }
})

await t.test('properties and matrix as a whole', async (t): Promise<void> => {
  const substitutionsVariables = {
    properties: { a: '1', b: '{{ properties.a }}', g: { x: 'X' } },
    matrix: { m: '1', n: '2' },
  }
  const substitute = async (input: string): Promise<string> =>
    await performSubstitutionsHelper(input, substitutionsVariables)

  t.equal(
    await substitute('{{ properties | keys | join: "," }}'),
    'a,b,g',
    'property names'
  )
  t.equal(
    await substitute('{{ matrix | keys | join: "," }}'),
    'm,n',
    'matrix names'
  )
  for (const filter of ['json', 'jsonify', 'inspect']) {
    for (const group of ['properties', 'matrix']) {
      await t.rejects(
        substitute(`{{ ${group} | ${filter} }}`),
        { message: /cannot be converted, use a name/ },
        `${group} | ${filter} fails`
      )
    }
  }
  t.equal(await substitute('{{ properties.g | json }}'), '{"x":"X"}', 'nested')
  t.equal(await substitute("{{ 'a' | inspect }}"), '"a"', 'other values')
})
