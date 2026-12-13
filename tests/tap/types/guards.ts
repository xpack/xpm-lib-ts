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

// The checks of the types are done by the compiler, with `compile-tests`.

// https://www.npmjs.com/package/tap
import t from 'tap'

// ----------------------------------------------------------------------------

import * as xpm from '../../../src/index.js'

// ============================================================================

await t.test('types - isString()', (t) => {
  const value: unknown = 'abc'
  if (xpm.isString(value)) {
    const length: number = value.length
    t.equal(length, 3)
  }
  t.end()
})

await t.test('types - isObject() on unknown values', (t) => {
  const value: unknown = { a: 1 }
  if (xpm.isObject(value)) {
    const a: unknown = value['a']
    t.equal(a, 1)
  }
  t.end()
})

await t.test('types - isObject() keeps the declared members', (t) => {
  const value: xpm.JsonXpack | undefined = { actions: { a: 'b' } }
  if (xpm.isObject(value)) {
    const actions: xpm.JsonActions | undefined = value.actions
    t.strictSame(actions, { a: 'b' })
  }
  t.end()
})

await t.test('types - isObject() does not exclude arrays', (t) => {
  const value: string[] | string = ['a']
  if (!xpm.isObject(value)) {
    const same: string[] | string = value
    t.equal(same.length, 1)
  }
  t.end()
})
