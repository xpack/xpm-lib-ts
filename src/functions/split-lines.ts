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

// The text comes from package.json files, which may be written on any
// system, so the line endings of the host are not relevant.

/**
 * Splits a text into lines.
 *
 * @param text - The text, with LF or CRLF line endings.
 * @returns The lines, without the line endings.
 */
export function splitLines(text: string): string[] {
  return text.split(/\r?\n/)
}

/**
 * Removes the line ending at the end of a text.
 *
 * @param text - The text, with LF or CRLF line endings.
 * @returns The text without the last line ending, if it had one.
 */
export function removeTrailingLineEnding(text: string): string {
  return text.replace(/\r?\n$/, '')
}

// ----------------------------------------------------------------------------
