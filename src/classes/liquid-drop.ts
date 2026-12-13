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

// https://www.npmjs.com/package/liquidjs
import * as liquidjs from 'liquidjs'

// https://www.npmjs.com/package/@xpack/logger
import { Logger } from '@xpack/logger'

// ----------------------------------------------------------------------------

import { LiquidSubstitutionsStrings } from '../data/substitutions-variables.js'
import type { JsonProperties } from '../types/json.js'
import { isJsonObject, isString } from '../functions/is-something.js'
import { TemplateError } from './errors.js'

// ============================================================================

// https://liquidjs.com/

// The names of the values being rendered, for each render context. It is
// shared by the two drops, since a cycle may pass through both.
const namesBeingRendered = new WeakMap<liquidjs.Context, Set<string>>()

/**
 * Renders the template found in a property or matrix value.
 *
 * @remarks
 * A value which refers to itself, directly or through other values, would
 * be rendered recursively until the process runs out of memory, so the
 * names being rendered are remembered, and a repeated one is an error.
 *
 * @param engine - The Liquid engine used to render the value.
 * @param context - The render context of the outer template.
 * @param name - The full name of the value, like <code>properties.a</code>.
 * @param template - The value.
 * @returns A promise that resolves to the rendered value.
 *
 * @throws {@link TemplateError}
 * If the value refers to itself.
 */
async function renderNested({
  engine,
  context,
  name,
  template,
}: {
  engine: liquidjs.Liquid
  context: liquidjs.Context
  name: string
  template: string
}): Promise<string> {
  let names = namesBeingRendered.get(context)
  if (names === undefined) {
    names = new Set()
    namesBeingRendered.set(context, names)
  }

  if (names.has(name)) {
    const chain = [...names, name]
    throw new TemplateError(
      `circular reference: ${chain.slice(chain.indexOf(name)).join(' -> ')}`
    )
  }

  names.add(name)
  try {
    return (await engine.parseAndRender(template, context)) as string
  } finally {
    names.delete(name)
  }
}

/**
 * Renders the Liquid templates of a property or matrix value.
 *
 * @remarks
 * An array with tags is rendered as a single template, since a tag may span
 * several elements, and the result is a string. Otherwise the elements are
 * rendered one by one, and the result is an array, as for an array without
 * templates.
 *
 * @param engine - The Liquid engine used to render the value.
 * @param context - The render context of the outer template.
 * @param name - The full name of the value, like <code>properties.a</code>.
 * @param value - The value; only strings and arrays contain templates.
 * @returns A promise that resolves to the rendered value.
 *
 * @throws {@link TemplateError}
 * If the value refers to itself.
 */
async function renderValue({
  engine,
  context,
  name,
  value,
}: {
  engine: liquidjs.Liquid
  context: liquidjs.Context
  name: string
  value: unknown
}): Promise<unknown> {
  const render = async (template: string): Promise<string> =>
    await renderNested({ engine, context, name, template })

  const hasTemplate = (element: unknown): boolean =>
    isString(element) && (element.includes('{{') || element.includes('{%'))

  if (!Array.isArray(value)) {
    return hasTemplate(value) ? await render(value as string) : value
  }

  const elements = value as unknown[]
  if (!elements.some((element) => hasTemplate(element))) {
    return elements
  }

  if (elements.join('').includes('{%')) {
    return await render(elements.join(''))
  }

  const results: unknown[] = []
  for (const element of elements) {
    results.push(
      hasTemplate(element) ? await render(element as string) : element
    )
  }
  return results
}

// ============================================================================

// The names of the values behind each view returned by hideDropMembers().
const namesByView = new WeakMap<object, string[]>()

/**
 * Returns the names of the values, if the input is the view of a drop.
 *
 * @remarks
 * Filters receive the view when a template uses <code>properties</code> or
 * <code>matrix</code> as a whole.
 *
 * @param input - The input of a filter.
 * @returns The names, or undefined if the input is not a view of a drop.
 */
export function getDropNames(input: unknown): string[] | undefined {
  return typeof input === 'object' && input !== null
    ? namesByView.get(input)
    : undefined
}

/**
 * Makes all the names of a drop resolve to the values it gives access to.
 *
 * @remarks
 * Liquid reads the members of a drop object before calling
 * <code>liquidMethodMissing()</code>, so names like
 * <code>constructor</code>, <code>toString</code>, or the names of the
 * members of the class would never reach the values. The returned view
 * shows only <code>liquidMethodMissing()</code>.
 *
 * @param drop - The properties or matrix drop.
 * @param names - The names of the values the drop gives access to.
 * @returns A view of the drop, to be passed to the Liquid context.
 */
export function hideDropMembers<T extends liquidjs.Drop>(
  drop: T,
  names: string[]
): T {
  const view = new Proxy(drop, {
    get(target, key): unknown {
      if (key === 'liquidMethodMissing') {
        const method = Reflect.get(target, key) as (
          ...args: unknown[]
        ) => unknown
        // The method uses the members, so it needs the real object.
        return method.bind(target)
      }
      return typeof key === 'string' ? undefined : Reflect.get(target, key)
    },
  })
  namesByView.set(view, names)
  return view
}

// ============================================================================

/**
 * Configuration parameters for constructing a properties drop instance.
 *
 * @remarks
 * This interface defines the required configuration for creating an
 * instance of {@link LiquidPropertiesDrop}. All properties are mandatory.
 *
 * The parameters provide the Liquid engine for nested template evaluation,
 * the properties map for value lookups, and the logger for diagnostic
 * output during property resolution and substitution.
 */
export interface LiquidPropertiesDropConstructorParameters {
  /**
   * The Liquid engine used to render nested substitutions.
   */
  engine: liquidjs.Liquid

  /**
   * The properties map used for substitutions.
   */
  properties: JsonProperties

  /**
   * The logger instance for output and diagnostics.
   */
  log: Logger
}

/**
 * Liquid drop that resolves `property` values for template substitutions.
 *
 * @remarks
 * This drop exposes properties to the Liquid engine and performs
 * additional substitutions when a property value itself contains Liquid syntax.
 *
 * Implements the Liquid Drop pattern to provide lazy property resolution and
 * recursive template evaluation. When a template accesses `properties.foo`,
 * the Liquid engine calls {@link LiquidPropertiesDrop.liquidMethodMissing}
 * which:
 *
 * <ol>
 * <li>Looks up the property value in the properties map.</li>
 * <li>Checks if the value contains Liquid syntax
 *   (<code>\{\{</code> or <code>\{%</code>).</li>
 * <li>If yes, recursively evaluates the value as a Liquid template.</li>
 * <li>Returns the final resolved value.</li>
 * </ol>
 *
 * This enables multi-level property references where one property can
 * reference another, which can reference yet another, with the engine
 * automatically resolving the entire chain.
 */
export class LiquidPropertiesDrop extends liquidjs.Drop {
  // --------------------------------------------------------------------------
  // Public Members.

  // --------------------------------------------------------------------------
  // Protected Members.

  /**
   * The logger instance for output and diagnostics.
   */
  protected readonly _log: Logger

  /**
   * The properties map used for substitutions.
   */
  protected readonly _properties: JsonProperties

  /**
   * The Liquid engine used to render nested substitutions.
   */
  protected readonly _engine: liquidjs.Liquid

  // --------------------------------------------------------------------------
  // Constructor.

  /**
   * Constructs a properties drop.
   *
   * @param engine - The Liquid engine used to render nested substitutions.
   * @param properties - The properties map used for substitutions.
   * @param log - The logger instance for output and diagnostics.
   */
  constructor({
    engine,
    properties,
    log,
  }: LiquidPropertiesDropConstructorParameters) {
    super()

    log.trace(`${LiquidPropertiesDrop.name}()`)

    this._log = log
    this._engine = engine
    this._properties = properties
  }

  // --------------------------------------------------------------------------
  // Public Methods.

  /**
   * Resolves a missing property and performs nested substitutions.
   *
   * @remarks
   * Called by the Liquid engine when a property is accessed that doesn't
   * exist as a regular method. This implements the Drop pattern for dynamic
   * property resolution.
   *
   * Resolution process:
   *
   * <ol>
   * <li>Validate the property exists, throw <code>InputError</code> if
   * not.</li>
   * <li>Retrieve the property value (any JSON value).</li>
   * <li>If neither a string nor an array, return as-is: objects, for Liquid
   *    to access nested properties, and numbers, booleans, and
   *    <code>null</code>, for Liquid to render and test them.</li>
   * <li>If array, join elements into a single string for processing.</li>
   * <li>If the value contains Liquid syntax, recursively render it with the
   *    current context to resolve nested references.</li>
   * <li>Return the final resolved value.</li>
   * </ol>
   *
   * Array values are concatenated without separators, allowing properties
   * to span multiple lines in JSON while producing a single string output.
   *
   * @param key - The property name requested by the template.
   * @param context - The Liquid rendering context.
   * @returns The resolved property value.
   *
   * @throws {@link TemplateError}
   * If the property is not defined.
   */
  override async liquidMethodMissing(
    key: string,
    context: liquidjs.Context
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Promise<any> {
    // console.log(key)

    if (
      !Object.hasOwn(this._properties, key) ||
      this._properties[key] === undefined
    ) {
      throw new TemplateError(`"properties.${key}" not defined`)
    }

    const log = this._log

    const value = this._properties[key]
    log.trace(
      `${LiquidPropertiesDrop.name}.liquidMethodMissing('${key}') in (`,
      value,
      ')'
    )

    const result = await renderValue({
      engine: this._engine,
      context,
      name: `properties.${key}`,
      value,
    })
    log.trace(
      `${LiquidPropertiesDrop.name}.liquidMethodMissing('${key}')` + ` => (`,
      result,
      ')'
    )
    return result
  }
}

// ============================================================================

/**
 * Configuration parameters for constructing a matrix drop instance.
 *
 * @remarks
 * This interface defines the required configuration for creating an
 * instance of {@link LiquidMatrixDrop}. All properties are mandatory.
 *
 * The parameters provide the Liquid engine for nested template evaluation,
 * the matrix parameters map for value lookups, and the logger for diagnostic
 * output during matrix parameter resolution and substitution.
 */
export interface LiquidMatrixDropConstructorParameters {
  /**
   * The Liquid engine used to render nested substitutions.
   */
  engine: liquidjs.Liquid

  /**
   * The matrix parameters map used for substitutions.
   */
  matrix: LiquidSubstitutionsStrings

  /**
   * The logger instance for output and diagnostics.
   */
  log: Logger
}

/**
 * Liquid drop that resolves `matrix` parameter values for templates.
 *
 * @remarks
 * This drop exposes matrix values to the Liquid engine and performs
 * nested substitutions when a matrix value contains Liquid syntax.
 *
 * Matrix parameters are used during template expansion to generate multiple
 * actions or build configurations from a single template definition. Each
 * expanded instance receives a specific combination of matrix values.
 *
 * Implements the same Drop pattern as {@link LiquidPropertiesDrop} but
 * for matrix-scoped variables. When a template accesses `matrix.arch`, the
 * engine calls {@link LiquidMatrixDrop.liquidMethodMissing} which resolves
 * the parameter value and recursively evaluates any nested Liquid syntax.
 *
 * Matrix parameters are isolated per template instance, ensuring that each
 * generated action or configuration has access only to its specific matrix
 * combination.
 */
export class LiquidMatrixDrop extends liquidjs.Drop {
  // --------------------------------------------------------------------------
  // Protected Members.

  /**
   * The logger instance for output and diagnostics.
   */
  protected readonly _log: Logger

  /**
   * The matrix parameters map used for substitutions.
   */
  protected readonly _matrix: LiquidSubstitutionsStrings

  /**
   * The Liquid engine used to render nested substitutions.
   */
  protected readonly _engine: liquidjs.Liquid

  // --------------------------------------------------------------------------
  // Constructor.

  /**
   * Constructs a matrix drop.
   *
   * @param engine - The Liquid engine used to render nested substitutions.
   * @param matrix - The matrix parameters map used for substitutions.
   * @param log - The logger instance for output and diagnostics.
   */
  constructor({ engine, matrix, log }: LiquidMatrixDropConstructorParameters) {
    super()

    log.trace(`${LiquidMatrixDrop.name}()`)

    this._log = log
    this._engine = engine
    this._matrix = matrix
  }

  // --------------------------------------------------------------------------
  // Public Methods.

  /**
   * Resolves a missing matrix parameter and performs nested substitutions.
   *
   * @remarks
   * Called by the Liquid engine when a matrix parameter is accessed that
   * doesn't exist as a regular method. This implements the Drop pattern for
   * dynamic matrix parameter resolution.
   *
   * Resolution process:
   *
   * <ol>
   * <li>Validate the parameter exists, throw <code>InputError</code> if
   * not.</li>
   * <li>Retrieve the parameter value (string, array, or object).</li>
   * <li>If object, return as-is for Liquid to access nested properties.</li>
   * <li>If array, join elements into a single string for processing.</li>
   * <li>If the value contains Liquid syntax, recursively render it with the
   *    current context to resolve nested references.</li>
   * <li>Return the final resolved value.</li>
   * </ol>
   *
   * This mirrors the behavior of {@link LiquidPropertiesDrop} but operates
   * on matrix parameters instead of properties. Matrix values can reference
   * other substitution variables, enabling complex template expansions.
   *
   * @param key - The matrix parameter name requested by the template.
   * @param context - The Liquid rendering context.
   * @returns The resolved matrix parameter value.
   *
   * @throws {@link TemplateError}
   * If the matrix parameter is not defined.
   */
  override async liquidMethodMissing(
    key: string,
    context: liquidjs.Context
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Promise<any> {
    // console.log(key)

    if (!Object.hasOwn(this._matrix, key) || this._matrix[key] === undefined) {
      throw new TemplateError(`"matrix.${key}" not defined`)
    }

    const log = this._log

    const value = this._matrix[key]
    log.trace(
      `${LiquidMatrixDrop.name}.liquidMethodMissing('${key}') in (`,
      value,
      ')'
    )

    // A null value is an error here, not an empty string.
    if ((value as unknown) === null) {
      throw new TemplateError(`"matrix.${key}" is null`)
    }

    if (isJsonObject(value)) {
      return value
    }

    const result = await renderValue({
      engine: this._engine,
      context,
      name: `matrix.${key}`,
      value,
    })
    log.trace(
      `${LiquidMatrixDrop.name}.liquidMethodMissing('${key}')` + ` => (`,
      result,
      ')'
    )
    return result
  }
}

// ----------------------------------------------------------------------------
