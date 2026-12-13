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

import { isJsonObject, isString } from './is-something.js'

// ============================================================================

// Substitutions are repeated while the output contains Liquid syntax, so
// braces which must reach the result as they are have to be hidden from the
// next passes. They are replaced by a character from the Unicode private use
// area, and restored after the last pass.
const PROTECTED_BRACE = ''

/**
 * The name of the context variable which asks the <code>raw</code> tag to
 * protect its content.
 */
export const PROTECT_RAW_KEY = '__xpmProtectRaw'

/**
 * Hides the braces of a string from the Liquid engine.
 *
 * @param text - The text to protect.
 * @returns The text without opening braces.
 */
export function protectBraces(text: string): string {
  return text.replaceAll('{', PROTECTED_BRACE)
}

/**
 * Restores the braces hidden by {@link protectBraces}.
 *
 * @param text - The protected text.
 * @returns The original text.
 */
export function restoreBraces(text: string): string {
  return text.replaceAll(PROTECTED_BRACE, '{')
}

/**
 * Hides the braces of all the strings in a value.
 *
 * @param value - A string, an array, or an object; other values are returned
 * unchanged.
 * @returns A protected copy of the value.
 */
export function protectValue(value: unknown): unknown {
  if (isString(value)) {
    return protectBraces(value as string)
  }

  if (Array.isArray(value)) {
    return (value as unknown[]).map((element) => protectValue(element))
  }

  if (isJsonObject(value)) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, element]) => [
        key,
        protectValue(element),
      ])
    )
  }

  return value
}

/**
 * Protects the values of the environment variables.
 *
 * @remarks
 * The environment is wrapped, not copied, because <code>process.env</code>
 * ignores the case of the names on Windows, which a copy would lose. The
 * values are protected when they are read.
 *
 * @param env - The environment, possibly undefined.
 * @returns A view of the environment with protected values, or the input
 * when it is not an object.
 */
export function protectEnvironment(env: unknown): unknown {
  if (!isJsonObject(env)) {
    return env
  }

  return new Proxy(env as Record<string, unknown>, {
    get(target, key): unknown {
      const value: unknown = Reflect.get(target, key)
      return isString(value) ? protectBraces(value as string) : value
    },
  })
}

/**
 * Protects the <code>package.json</code> content, except the
 * <code>xpack</code> section.
 *
 * @remarks
 * The <code>xpack</code> section is where templates are written, so its
 * strings must continue to be substituted; the other fields are data.
 *
 * @param jsonPackage - The parsed <code>package.json</code>, possibly
 * undefined.
 * @returns A copy with protected values, or the input when it is not an
 * object.
 */
export function protectPackage(jsonPackage: unknown): unknown {
  if (!isJsonObject(jsonPackage)) {
    return jsonPackage
  }

  return Object.fromEntries(
    Object.entries(jsonPackage as Record<string, unknown>).map(
      ([key, value]) => [key, key === 'xpack' ? value : protectValue(value)]
    )
  )
}

// ----------------------------------------------------------------------------
