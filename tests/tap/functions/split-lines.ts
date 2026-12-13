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

import * as xpm from '../../../src/index.js'
import {
  removeTrailingLineEnding,
  splitLines,
} from '../../../src/functions/split-lines.js'
import { log } from '../../helpers/index.js'

// ============================================================================

await t.test('splitLines - both line endings', (t) => {
  t.same(splitLines('a\nb\r\nc'), ['a', 'b', 'c'])
  t.same(removeTrailingLineEnding('a\n'), 'a')
  t.same(removeTrailingLineEnding('a\r\n'), 'a')
  t.same(removeTrailingLineEnding('a'), 'a')
  t.end()
})

await t.test('line endings in package.json', async (t) => {
  const dataModel = new xpm.DataModel({
    log,
    jsonPackage: {
      name: 'a',
      version: '1.0.0',
      xpack: {
        properties: { two: 'c\r\nd\r\n' },
        actions: {
          lf: 'a\nb\n',
          crlf: 'a\r\nb\r\n',
          list: ['a\r\nb', 'c'],
          filtered: '{{ properties.two | split_lines | join: "," }}',
          'm-{{ matrix.v }}': {
            matrix: { v: ['{{ properties.two }}'] },
            template: 'e {{ matrix.v }}',
          },
        },
      },
    },
  })

  const actions = dataModel.actions
  await actions.initialise()

  const commands: Record<string, string[]> = {}
  for (const name of actions.names) {
    const action = actions.get(name)
    await action.initialise()
    commands[name] = [...action.commands]
  }
  t.strictSame(commands, {
    lf: ['a', 'b'],
    crlf: ['a', 'b'],
    list: ['a', 'b', 'c'],
    filtered: ['c,d,'],
    'm-c': ['e c'],
    'm-d': ['e d'],
  })
})
