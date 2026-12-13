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

import assert from 'node:assert'
import * as util from 'node:util'
import * as readline from 'node:readline/promises'
import * as path from 'node:path'
import * as fs from 'node:fs/promises'

// https://www.npmjs.com/package/liquidjs
import { Liquid, LiquidError, LiquidOptions } from 'liquidjs'

import { Logger } from '@xpack/logger'

// ----------------------------------------------------------------------------

import {
  InitTemplateItemValue,
  InitTemplatePropertiesDefinitions,
  InitTemplateSubstitutionsVariables,
} from '../types/xpm-init-template.js'
import { Context } from '../types/xpm.js'
import {
  isString,
  isObject,
  isBoolean,
  isNumber,
} from '../functions/is-something.js'
import {
  InputError,
  OutputError,
  ConfigurationError,
  TemplateError,
} from './errors.js'
import { LiquidEngine } from './liquid-engine.js'
import { createSubstitutionsVariables } from '../data/substitutions-variables.js'
import type { Policies } from './policies.js'

// ============================================================================

/**
 * Checks a condition of the properties definitions of a template.
 *
 * @param condition - The condition which must be true.
 * @param message - The message of the error.
 *
 * @throws {@link ConfigurationError}
 * If the condition is false.
 */
function checkDefinition(
  condition: unknown,
  message: string
): asserts condition {
  if (!condition) {
    throw new ConfigurationError(message)
  }
}

// ============================================================================

/**
 * Configuration parameters for constructing an `xpm init` template.
 *
 * @remarks
 * This interface defines the required configuration for creating an
 * instance of {@link InitTemplateBase} or its derived classes. All
 * properties are mandatory except for the optional `process` parameter,
 * parameter, which defaults to the global Node.js `process` object when
 * not specified.
 *
 * The parameters provide the template with access to the <b>xpm</b>
 * context, file system paths, property definitions, and the process
 * environment necessary for template operations.
 */
export interface InitTemplateConstructorParameters {
  /**
   * The <b>xpm</b> context containing configuration and logging utilities.
   */
  context: Context

  /**
   * The absolute path to the templates folder.
   *
   * @remarks
   * Mandatory, unless the deprecated <code>templatesPath</code> is used.
   */
  templatesFolderPath?: string

  /**
   * The former name of <code>templatesFolderPath</code>, ignored when that
   * is defined.
   *
   * @deprecated Use <code>templatesFolderPath</code>.
   */
  templatesPath?: string

  /**
   * The absolute path to the module folder.
   *
   * @deprecated Compute it in the template.
   */
  __dirname?: string

  /**
   * Definitions of all properties supported by this template.
   */
  propertiesDefinitions: InitTemplatePropertiesDefinitions

  /**
   * The Node.js process object (defaults to the global `process`).
   * Intended for testing purposes to allow mocking of process properties
   * and methods.
   */
  process?: NodeJS.Process

  /**
   * Optional configuration options for the Liquid templating engine.
   *
   * @remarks
   * These options customise the behaviour of the Liquid template engine
   * used for rendering template files. The options are merged with the
   * required `root` property (set to `templatesFolderPath`) when
   * initialising
   * the engine. Common options include `strictFilters`,
   * `strictVariables`, and `trimOutputLeft`/`trimOutputRight` for
   * controlling whitespace handling.
   *
   * Refer to the Liquid documentation for the complete list of available
   * configuration options:
   * \<https://liquidjs.com/tutorials/options.html\>
   */
  options?: LiquidOptions

  /**
   * The policy flags instance that governs template behaviour.
   *
   * @remarks
   * The `Policies` instance encapsulates compatibility flags derived
   * from the minimum required <b>xpm</b> version declared by the
   * package being initialised. These flags control how the template
   * builds its substitution variables:
   *
   * <ul>
   * <li>When <code>Policies.topPropertiesXpmInitTemplate</code> is
   *    <code>true</code> (legacy, <b>xpm</b> \< 0.23.0), configuration
   *    properties are spread at the top level of
   *    <code>substitutionsVariables</code> for direct access in
   *    templates.</li>
   * <li>When <code>Policies.topPropertiesXpmInitTemplate</code> is
   *    <code>false</code> (modern, <b>xpm</b> \>= 0.23.0),
   *    configuration properties are grouped under
   *    <code>substitutionsVariables.matrix</code>, and base variables
   *    from <code>liquidSubstitutionsVariablesBase</code> are merged into
   *    <code>substitutionsVariables.properties</code>.</li>
   * </ul>
   */
  policies: Policies
}

/**
 * Base class for `xpm init` templates.
 *
 * @remarks
 * This abstract class provides the foundation for template-based project
 * initialisation. It handles the complete workflow: property validation,
 * interactive user prompts for missing mandatory values, variable
 * substitution, and file generation using the Liquid templating engine.
 *
 * Template workflow:
 *
 * <ol>
 * <li>Properties are validated against their definitions</li>
 * <li>Missing mandatory properties trigger interactive prompts (if TTY)</li>
 * <li>Substitution variables are prepared from properties</li>
 * <li>The <code>InitTemplateBase.generate()</code> method creates project
 * files</li>
 * </ol>
 *
 * Derived classes must implement {@link InitTemplateBase.generate}
 * to define the specific files and folder structure to create.
 */
export abstract class InitTemplateBase {
  // --------------------------------------------------------------------------
  // Public Members.

  // --------------------------------------------------------------------------
  // Protected Members.

  /**
   * The <b>xpm</b> context containing configuration and logging utilities.
   */
  readonly context: Context

  /**
   * The logger instance for output and diagnostics.
   */
  readonly log: Logger

  /**
   * Definitions of all properties supported by this template.
   */
  readonly propertiesDefinitions: InitTemplatePropertiesDefinitions = {}

  /**
   * The absolute path to the templates folder.
   */
  readonly templatesFolderPath: string

  /**
   * The absolute path to the module folder, or an empty string if not
   * passed to the constructor.
   *
   * @deprecated Compute it in the template.
   */
  readonly __dirname: string

  /**
   * The Liquid templating engine instance.
   */
  readonly engine: Liquid

  /**
   * The variables to be used for template substitutions.
   *
   * @remarks
   * Set by {@link InitTemplateBase.run}. The member cannot be assigned,
   * but templates may add entries to the object.
   *
   * @returns The variables, or undefined before `run()`.
   */
  get substitutionsVariables(): InitTemplateSubstitutionsVariables | undefined {
    return this._substitutionsVariables
  }

  /**
   * Flag indicating whether the template is running in interactive mode.
   *
   * @remarks
   * This flag determines whether the template execution involved user
   * interaction through terminal prompts for missing mandatory property
   * values.
   *
   * State management:
   *
   * <ol>
   * <li>Initialised to <code>false</code> upon construction.</li>
   * <li>Set to <code>true</code> in {@link InitTemplateBase.run} if at least
   *    one mandatory property was missing and required interactive
   *    prompting.</li>
   * <li>Set to <code>false</code> if all mandatory properties were provided
   *    via command-line options.</li>
   * </ol>
   *
   * When interactive mode is activated, the context start time is reset
   * after user input to exclude interactive time from performance metrics,
   * ensuring accurate measurement of the template processing duration.
   *
   * @returns True if the user was asked for values.
   */
  get isInteractive(): boolean {
    return this._isInteractive
  }

  /**
   * The Node.js process object for accessing runtime environment information.
   *
   * @remarks
   * This reference provides access to process properties including standard
   * I/O streams, platform information, and architecture details. It is
   * configurable via the constructor to support testing scenarios where
   * process properties need to be mocked or controlled.
   *
   * Usage within the template:
   *
   * <ol>
   * <li>Platform detection via <code>process.platform</code> and
   *    <code>process.arch</code> for
   *    platform-specific property validation.</li>
   * <li>TTY detection via <code>stdin.isTTY</code> and
   *    <code>stdout.isTTY</code> to determine
   *    whether interactive prompting is possible.</li>
   * <li>Standard I/O access for interactive user prompts and diagnostic
   *    output.</li>
   * </ol>
   *
   * Defaults to the global Node.js <code>process</code> object when not
   * explicitly provided in the constructor, enabling normal runtime
   * behaviour whilst allowing test environments to inject controlled
   * process implementations.
   */
  readonly process: NodeJS.Process

  /**
   * The policy flags instance that governs template behaviour.
   *
   * @remarks
   * Stores the {@link Policies} instance supplied via the constructor.
   * It is consulted in {@link InitTemplateBase.run} to determine
   * which substitution variable layout to build:
   *
   * <ul>
   * <li>Legacy layout (<code>Policies.topPropertiesXpmInitTemplate</code>
   *    is <code>true</code>): configuration properties are spread at the top
   *    level of <code>substitutionsVariables</code>.</li>
   * <li>Modern layout (<code>false</code>): configuration properties are
   *    placed under <code>substitutionsVariables.matrix</code>, and
   *    base variables from
   *    <code>liquidSubstitutionsVariablesBase</code> populate
   *    <code>substitutionsVariables.properties</code>.</li>
   * </ul>
   */
  readonly policies: Policies

  /**
   * The former name of `templatesFolderPath`.
   *
   * @returns The absolute path to the templates folder.
   *
   * @deprecated Use `templatesFolderPath`.
   */
  get templatesPath(): string {
    return this.templatesFolderPath
  }

  // --------------------------------------------------------------------------
  // Protected Members.

  /**
   * The value of {@link InitTemplateBase.substitutionsVariables}.
   */
  protected _substitutionsVariables?: InitTemplateSubstitutionsVariables

  /**
   * The value of {@link InitTemplateBase.isInteractive}.
   */
  protected _isInteractive = false

  // --------------------------------------------------------------------------
  // Constructor.

  /**
   * Constructs an `xpm init` template instance.
   *
   * @param context - The <b>xpm</b> context containing configuration and
   *    logging.
   * @param templatesFolderPath - The absolute path to the templates folder.
   * @param templatesPath - Deprecated name of
   *    <code>templatesFolderPath</code>.
   * @param __dirname - Deprecated, the absolute path to the module folder.
   * @param propertiesDefinitions - The definitions of all supported properties.
   *
   * @throws {@link ConfigurationError}
   * If a property definition is invalid.
   */
  constructor({
    context,
    templatesFolderPath,
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    templatesPath,
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    __dirname,
    propertiesDefinitions,
    process: _process = process,
    options,
    policies,
  }: InitTemplateConstructorParameters) {
    assert(context, 'context is required')
    assert(context.log, 'context.log is required')
    assert(context.config, 'context.config is required')
    assert(context.config.projectName, 'context.config.projectName is required')
    assert(context.config.properties, 'context.config.properties is required')
    const folderPath = templatesFolderPath ?? templatesPath
    assert(folderPath, 'templatesFolderPath is required')
    assert(propertiesDefinitions, 'propertiesDefinitions is required')

    this.context = context
    this.log = context.log

    this.propertiesDefinitions = propertiesDefinitions
    this.templatesFolderPath = folderPath
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    this.__dirname = __dirname ?? ''

    this.process = _process

    this.policies = policies

    this._validatePropertiesDefinitions()

    // https://liquidjs.com
    this.engine = new LiquidEngine({
      options: {
        ...options,
        root: this.templatesFolderPath,
      },
    })
  }

  // --------------------------------------------------------------------------
  // Public Methods.

  /**
   * Executes the template initialisation process.
   *
   * @remarks
   * This method orchestrates the complete template initialisation workflow.
   * It validates all provided properties, determines whether interactive
   * mode is required (when mandatory properties are missing), prompts for
   * missing values if in a TTY environment, prepares substitution variables
   * including the current year, and invokes the template-specific
   * {@link InitTemplateBase.generate} method to create project files.
   *
   * The method automatically applies default values to optional properties
   * that were not explicitly set. In interactive mode, the timer is reset
   * after user input to exclude interactive time from performance metrics.
   *
   * @returns A promise that resolves to 0 on success.
   *
   * @throws {@link InputError}
   * If property validation fails or interactive mode is required but not
   * available (non-TTY environment).
   */
  async run(): Promise<number> {
    const log = this.log
    log.trace(`${this.constructor.name}.run()`)

    log.info()

    const context = this.context
    const config = context.config

    assert(config.properties, 'config.properties is required')

    const validationErrors: string[] = []
    for (const [key, val] of Object.entries(config.properties)) {
      try {
        config.properties[key] = this.validatePropertyValue(key, val as string)
      } catch (error) {
        if (error instanceof Error) {
          const errorMessage = `${key}: ${error.message}`
          log.error(errorMessage)
          validationErrors.push(errorMessage)
        }
      }
    }
    if (validationErrors.length > 0) {
      throw new InputError(
        validationErrors.length === 1
          ? '1 invalid property'
          : `${String(validationErrors.length)} invalid properties`
      )
    }

    // Properties set by `--property name=value` are in `config.properties`.

    // If there is at least one mandatory property without an explicit value,
    // enter the interactive mode and ask for the missing values.

    const mustAsk = Object.entries(this.propertiesDefinitions).some(
      ([key, definition]) => {
        return (
          definition.isMandatory && this._isMissing(config.properties?.[key])
        )
      }
    )

    let isInteractive
    if (mustAsk) {
      // Need to ask for more values.
      if (!(this.process.stdin.isTTY && this.process.stdout.isTTY)) {
        throw new InputError('Interactive mode not possible without a TTY.')
      }

      await this._askForMoreValues()
      log.trace(util.inspect(config.properties))

      // Reset start time to skip interactive time.
      context.startTime = Date.now()
      isInteractive = true
    } else {
      // Properties without explicit values get their defaults.
      Object.entries(this.propertiesDefinitions).forEach(([key, val]) => {
        assert(config.properties, 'config.properties is required')
        if (
          this._isMissing(config.properties[key]) &&
          val.default !== undefined
        ) {
          config.properties[key] = val.default
        }
      })
      isInteractive = false
    }

    this._isInteractive = isInteractive

    const currentTime = new Date()

    let substitutionsVariables: InitTemplateSubstitutionsVariables

    if (this.policies.topPropertiesXpmInitTemplate) {
      substitutionsVariables = {
        // Spread all config properties for easier access in templates.
        ...config.properties,
        // Also pass the properties grouped.
        properties: config.properties,
        // An array with the property names, for iteration in templates.
        propertiesNames: Object.keys(config.properties),
        // The project name, for convenience.
        projectName: config.projectName,
        // Current year, for copyright statements.
        year: currentTime.getFullYear().toString(),
      }
    } else {
      substitutionsVariables = {
        ...createSubstitutionsVariables(),
        // Pass the configuration properties grouped.
        matrix: {
          ...config.properties,
        },
        // An array with the property names, for iteration in templates.
        propertiesNames: Object.keys(config.properties),
        // The project name, for convenience.
        projectName: config.projectName,
        // Current year, for copyright statements.
        year: currentTime.getFullYear().toString(),
      }
    }

    this._substitutionsVariables = substitutionsVariables
    await this.generate()

    return 0 // success
  }

  /**
   * Generates the project files from the template.
   *
   * @remarks
   * This abstract method must be implemented by derived classes to define
   * the specific files and folder structure to create for the project.
   * Implementations should use {@link InitTemplateBase.copyFile},
   * {@link InitTemplateBase.copyFolder}, and
   * {@link InitTemplateBase.render} to create the project structure.
   * The substitution variables are available via the
   * {@link InitTemplateBase.substitutionsVariables} property.
   *
   * The implementation must be <b>asynchronous</b> to allow for file system
   * operations.
   *
   * Implementations which access the project files directly, for example
   * with `fs.rm()`, must build the paths with
   * `path.join(this.context.config.cwd, ...)`. Node.js resolves a relative
   * path against the folder of the process, which is not necessarily
   * `config.cwd`, the folder of the project. The two are the same when run
   * by <b>xpm</b>.
   *
   * Direct accesses are not protected by these methods, so such
   * implementations must honour <code>config.doForce</code> and
   * <code>config.isDryRun</code> themselves.
   *
   * @returns A promise that resolves when generation is complete.
   */
  abstract /* async */ generate(): Promise<void>

  /**
   * Determines whether the current platform is supported.
   *
   * @remarks
   * This method checks platform compatibility using a two-tier matching
   * strategy. First, it looks for an exact match with the current
   * platform-architecture combination (e.g., `darwin-arm64`). If not
   * found, it checks for a platform-only match (e.g., `darwin`). Returns
   * `false` if the platforms array is undefined, empty, or contains no
   * matches for the current execution environment.
   *
   * @param platforms - The array of supported platform identifiers, or
   * undefined if no platforms are specified.
   * @returns `true` if the current platform is supported, `false`
   * otherwise.
   */
  isPlatformSupported(platforms: string[] | undefined): boolean {
    assert(platforms && platforms.length !== 0, 'platforms array is required')

    if (platforms.includes(`${this.process.platform}-${this.process.arch}`)) {
      return true
    }

    if (platforms.includes(this.process.platform)) {
      return true
    }

    return false
  }

  /**
   * Copies a single file from the templates folder to the destination.
   *
   * @remarks
   * This method resolves the source file path relative to the templates
   * folder and copies it to the destination, creating any necessary
   * parent directories. The file is copied without modifications,
   * preserving its content and structure. Use
   * {@link InitTemplateBase.render} instead if variable substitution
   * is needed.
   *
   * A relative <code>destinationFilePath</code> is resolved against
   * <code>config.cwd</code>, the folder of the project.
   *
   * An existing file is not overwritten, unless
   * <code>config.doForce</code> is set; the files generated before the
   * failure are not removed. With <code>config.isDryRun</code>, nothing
   * is written.
   *
   * @param sourceFileRelativePath - The relative path to the source file
   * within the templates folder.
   * @param destinationFilePath - The destination file path (defaults to
   * the same relative path as the source).
   * @returns A promise that resolves when the file has been copied.
   *
   * @throws {@link OutputError}
   * If the destination file exists.
   */
  async copyFile({
    sourceFileRelativePath,
    destinationFilePath = sourceFileRelativePath,
  }: {
    sourceFileRelativePath: string
    destinationFilePath?: string
  }): Promise<void> {
    assert(sourceFileRelativePath, 'sourceFileRelativePath is required')
    assert(destinationFilePath, 'destinationFilePath is required')

    const log = this.log

    const cwd = this.context.config.cwd
    const destinationPath = path.resolve(cwd, destinationFilePath)
    const destinationFileRelativePath = path.relative(cwd, destinationPath)

    log.info(`Copying file '${destinationFileRelativePath}'...`)

    await this._checkDestination(destinationPath)
    if (this.context.config.isDryRun) {
      return
    }

    await fs.mkdir(path.dirname(destinationPath), { recursive: true })

    const sourceFileAbsolutePath = path.resolve(
      this.templatesFolderPath,
      sourceFileRelativePath
    )
    await fs.copyFile(sourceFileAbsolutePath, destinationPath)
  }

  /**
   * Copies an entire folder from the templates folder to the destination.
   *
   * @remarks
   * This method recursively copies the complete folder structure,
   * including all files and subfolders, from the source to the
   * destination. The entire folder tree is replicated, preserving the
   * relative paths and structure. Files are copied without
   * modifications; use {@link InitTemplateBase.render} for
   * individual files that require variable substitution.
   *
   * A relative <code>destinationFolderPath</code> is resolved against
   * <code>config.cwd</code>, the folder of the project.
   *
   * Existing folders are reused, but an existing file is not overwritten,
   * unless <code>config.doForce</code> is set; the files copied before the
   * failure are not removed. With <code>config.isDryRun</code>, nothing
   * is written.
   *
   * @param sourceFolderRelativePath - The relative path to the source folder
   * within the templates folder.
   * @param destinationFolderPath - The destination folder path (defaults to the
   * same relative path as the source).
   * @returns A promise that resolves when the folder has been copied.
   *
   * @throws {@link OutputError}
   * If a destination file exists.
   */
  async copyFolder({
    sourceFolderRelativePath,
    destinationFolderPath = sourceFolderRelativePath,
  }: {
    sourceFolderRelativePath: string
    destinationFolderPath?: string
  }): Promise<void> {
    assert(sourceFolderRelativePath, 'sourceFolderRelativePath is required')
    assert(destinationFolderPath, 'destinationFolderPath is required')

    const log = this.log

    log.info(`Copying folder '${destinationFolderPath}'...`)

    const sourceFolderAbsolutePath = path.resolve(
      this.templatesFolderPath,
      sourceFolderRelativePath
    )
    await this._copyFolderRecursively({
      sourceFolderPath: sourceFolderAbsolutePath,
      destinationFolderPath: path.resolve(
        this.context.config.cwd,
        destinationFolderPath
      ),
    })
  }

  /**
   * Renders a template file using Liquid and writes the output.
   *
   * @remarks
   * This method processes a template file through the Liquid templating
   * engine with the provided substitution variables, generating the final
   * output file. Parent directories are created automatically if they do
   * not exist. The template file should be located in the templates
   * folder and use Liquid syntax for variable references (e.g.,
   * `{{ variableName }}`).
   *
   * The substitution variables include all project properties plus
   * additional context like the current year. If substitutionsVariables
   * is not provided, the instance's substitutionsVariables property is
   * used.
   *
   * A relative <code>destinationFilePath</code> is resolved against
   * <code>config.cwd</code>, the folder of the project.
   *
   * An existing file is not overwritten, unless
   * <code>config.doForce</code> is set; the files generated before the
   * failure are not removed. With <code>config.isDryRun</code>, the
   * template is evaluated, but nothing is written.
   *
   * @param sourceFilePath - The absolute path to the template
   * file within the templates folder.
   * @param destinationFilePath - The destination path for the rendered
   * file.
   * @param substitutionsVariables - The variables to use for template
   * substitutions (defaults to the instance's substitutionsVariables).
   * @returns A promise that resolves when the file has been rendered and
   * written.
   *
   * @throws {@link TemplateError}
   * If the template cannot be evaluated.
   *
   * @throws {@link OutputError}
   * If the template cannot be read, the destination file exists, or the
   * file cannot be written.
   */
  async render({
    sourceFilePath,
    destinationFilePath,
    substitutionsVariables = this.substitutionsVariables,
  }: {
    sourceFilePath: string
    destinationFilePath: string
    substitutionsVariables?: InitTemplateSubstitutionsVariables
  }): Promise<void> {
    assert(sourceFilePath, 'sourceFilePath is required')
    assert(destinationFilePath, 'destinationFilePath is required')
    assert(
      substitutionsVariables !== undefined,
      'substitutionsVariables is required for rendering templates. ' +
        'Ensure that run() has been called to prepare the variables.'
    )

    const log = this.log
    const context = this.context
    const config = context.config
    const cwd = config.cwd

    const destinationPath = path.resolve(cwd, destinationFilePath)
    const destinationFileRelativePath = path.relative(cwd, destinationPath)

    log.info(
      `Rendering template '${sourceFilePath}' as ` +
        `'${destinationFileRelativePath}'...`
    )

    log.trace(`render(${sourceFilePath}, ${destinationFilePath})`)

    // const headerPath = path.resolve(codePath, `${pnam}.h`)
    try {
      const fileContent = (await this.engine.renderFile(
        sourceFilePath,
        substitutionsVariables
      )) as string

      await this._checkDestination(destinationPath)
      if (config.isDryRun) {
        return
      }

      await fs.mkdir(path.dirname(destinationPath), { recursive: true })
      await fs.writeFile(destinationPath, fileContent, 'utf8')
    } catch (error) {
      if (error instanceof LiquidError) {
        throw new TemplateError(error.message, { cause: error })
      }
      if (error instanceof Error) {
        throw new OutputError(error.message, { cause: error })
      }
      throw error
    }
  }

  /**
   * Validates a property value against its definition.
   *
   * @remarks
   * This method checks whether the provided value is valid for the
   * specified property according to its type definition. It performs
   * type-specific validation and conversion:
   *
   * <ul>
   * <li><b>For <code>select</code> properties:</b> validates against
   *    allowed items andchecks platform compatibility if specified</li>
   * <li><b>For <code>boolean</code> properties:</b> converts
   *    <code>'true'</code>/<code>'false'</code>
   *    strings to booleans</li>
   * <li><b>For <code>number</code> properties:</b> converts strings
   *    to numbers</li>
   * </ul>
   *
   * If the value is empty and a default is defined, the default value is
   * returned. For select properties with platform restrictions, only
   * platform-compatible items are considered valid.
   *
   * @param name - The property name to validate.
   * @param value - The property value to validate.
   * @returns The validated and potentially converted value (string,
   * boolean, or number).
   *
   * @throws {@link ConfigurationError}
   * If the property is unsupported or the value is invalid.
   */
  validatePropertyValue(
    name: string,
    value: string
  ): string | boolean | number {
    const propDef = this.propertiesDefinitions[name]

    if (propDef === undefined) {
      throw new ConfigurationError(`Unsupported property '${name}'`)
    }
    const trimmedValue = value.trim()

    if (trimmedValue === '') {
      if (propDef.default !== undefined) {
        return propDef.default
      }
    } else {
      switch (propDef.type) {
        case 'select':
          assert(
            propDef.items,
            `Property '${name}' of type 'select' has no items.`
          )
          if (propDef.items[value]) {
            if (typeof propDef.items[value] === 'string') {
              return value
            } else if (
              typeof propDef.items[value] === 'object' &&
              this.isPlatformSupported(propDef.items[value].platforms)
            ) {
              return value
            }
          }
          break

        case 'boolean':
          if (trimmedValue === 'true') {
            return true
          } else if (trimmedValue === 'false') {
            return false
          }
          break

        case 'number': {
          const num = Number(trimmedValue)
          if (isFinite(num)) {
            return num
          }
          break
        }

        case 'string':
          return value

        // No default, the definition was already validated.
      }
    }

    throw new ConfigurationError(
      `Unsupported value '${value}' for property '${name}'`
    )
  }

  // --------------------------------------------------------------------------
  // Protected Methods.

  /**
   * Prompts the user interactively for missing property values.
   *
   * @remarks
   * This method creates a readline interface and iteratively prompts the
   * user to provide values for properties without explicit values. For
   * each property, the prompt displays:
   *
   * <ul>
   * <li>The property label</li>
   * <li>Valid options (for select and boolean types)</li>
   * <li>The default value in brackets, if available</li>
   * </ul>
   *
   * If the user enters '?', help text is displayed showing the property
   * description and all valid options with their descriptions. Invalid
   * responses are rejected and the prompt is repeated until a valid value
   * is provided. Platform-incompatible options are excluded from select
   * properties.
   *
   * @returns A promise that resolves when all missing values have been
   * collected.
   */
  protected async _askForMoreValues() {
    const context = this.context
    const config = context.config

    assert(config.properties, 'config.properties is required')

    const rl = readline.createInterface({
      input: this.process.stdin,
      output: this.process.stdout,
    })

    // Close the interface, otherwise stdin is still read after the last
    // answer, and the process does not terminate by itself.
    try {
      for (const [name, definition] of Object.entries(
        this.propertiesDefinitions
      )) {
        if (!this._isMissing(config.properties[name])) {
          continue
        }
        let prompt = `${definition.label}?`
        switch (definition.type) {
          case 'select': {
            prompt += ' ('
            const validItems = []
            assert(definition.items, 'definition.items is required')
            for (const [ikey, ival] of Object.entries(definition.items)) {
              if (isString(ival)) {
                validItems.push(ikey)
              } else if (
                isObject(ival) &&
                this.isPlatformSupported(
                  (ival as InitTemplateItemValue).platforms
                )
              ) {
                validItems.push(ikey)
              }
            }
            prompt += validItems.join(', ')
            prompt += ', ?)'
            break
          }
          case 'string':
            prompt += ' (string, ?)'
            break
          case 'number':
            prompt += ' (number, ?)'
            break
          case 'boolean':
            prompt += ' (true, false, ?)'
            break
          // No default, the definition was already validated.
        }

        if (definition.default !== undefined) {
          prompt += ` [${String(definition.default)}]`
        }
        prompt += ': '

        const MAX_RETRIES = 42
        let retryCount = 0

        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        while (true) {
          /* c8 ignore start - Defensive check. */
          if (++retryCount > MAX_RETRIES) {
            throw new InputError(
              `Too many invalid attempts for property '${name}' ` +
                `(limit: ${String(MAX_RETRIES)})`
            )
          }
          /* c8 ignore stop */

          const answer = (await rl.question(prompt)).trim()
          // console.log('{' + answer + '}')
          try {
            const value = this.validatePropertyValue(name, answer)
            // console.log('[' + value + ']')
            config.properties[name] = value
            break
          } catch (error) {
            if (error instanceof Error) {
              this.log.trace(error.message)
            }
            this.process.stdout.write(`${definition.description}\n`)
            if (definition.type === 'select') {
              assert(definition.items, 'definition.items is required')
              for (const [ikey, ival] of Object.entries(definition.items)) {
                if (isString(ival)) {
                  this.process.stdout.write(`- ${ikey}: ${ival}\n`)
                } else if (
                  isObject(ival) &&
                  this.isPlatformSupported(
                    (ival as InitTemplateItemValue).platforms
                  )
                ) {
                  this.process.stdout.write(
                    `- ${ikey}: ${(ival as InitTemplateItemValue).message}\n`
                  )
                }
              }
            }
          }
        }
      }
    } finally {
      rl.close()
    }
  }

  /**
   * Checks whether a property has no value.
   *
   * @remarks
   * Testing for truthiness is not suitable, since <code>false</code> and
   * <code>0</code> are valid values.
   *
   * @param value - The property value.
   * @returns True if the value is undefined or an empty string.
   */
  protected _isMissing(value: string | boolean | number | undefined): boolean {
    return value === undefined || value === ''
  }

  /**
   * Refuses to overwrite an existing file.
   *
   * @remarks
   * Files in the project folder may contain the work of the user, so they
   * are replaced only when <code>config.doForce</code> is set. Call it
   * before writing each file. A symbolic link counts as an existing file,
   * even when its target is missing.
   *
   * @param destinationPath - The absolute path of the file to be written.
   * @returns A promise that resolves if the file may be written.
   *
   * @throws {@link OutputError}
   * If the file exists.
   */
  protected async _checkDestination(destinationPath: string): Promise<void> {
    const config = this.context.config
    if (config.doForce) {
      return
    }

    // Other failures are reported by the write itself.
    const exists = await fs.lstat(destinationPath).then(
      () => true,
      () => false
    )
    if (exists) {
      const relativePath = path.relative(config.cwd, destinationPath)
      throw new OutputError(
        `file '${relativePath}' already exists and was not overwritten; ` +
          'the files generated before it were kept'
      )
    }
  }

  /**
   * Recursively copies all contents of a source folder to a destination folder.
   *
   * @remarks
   * This internal method traverses the source folder structure and replicates
   * it at the destination, copying all files and recursively processing
   * subfolders.
   *
   * @param sourceFolderPath - The absolute path to the source folder.
   * @param destinationFolderPath - The absolute path to the destination folder.
   * @returns A promise that resolves when all contents have been copied.
   */
  protected async _copyFolderRecursively({
    sourceFolderPath,
    destinationFolderPath,
  }: {
    sourceFolderPath: string
    destinationFolderPath: string
  }): Promise<void> {
    // const log = this.log

    const isDryRun = this.context.config.isDryRun
    if (!isDryRun) {
      await fs.mkdir(destinationFolderPath, { recursive: true })
    }

    const dirents = await fs.readdir(sourceFolderPath, {
      withFileTypes: true,
    })

    for (const dirent of dirents) {
      // log.trace(dirent.name)

      if (dirent.isDirectory()) {
        await this._copyFolderRecursively({
          sourceFolderPath: path.join(sourceFolderPath, dirent.name),
          destinationFolderPath: path.join(destinationFolderPath, dirent.name),
        })
      } else {
        const destinationPath = path.join(destinationFolderPath, dirent.name)
        await this._checkDestination(destinationPath)
        if (!isDryRun) {
          await fs.copyFile(
            path.join(sourceFolderPath, dirent.name),
            destinationPath
          )
        }
      }
    }
  }

  /**
   * Validates the structure and content of property definitions.
   *
   * @remarks
   * This internal method performs comprehensive validation of the property
   * definitions object during template construction, ensuring all definitions
   * are well-formed and internally consistent before the template is used.
   *
   * Validation steps:
   *
   * <ol>
   * <li><b>Overall structure:</b>
   *   <ul>
   *   <li>Verifies that <code>propertiesDefinitions</code> is an object.</li>
   *   <li>Ensures at least one property is defined (not empty).</li>
   *   </ul>
   * </li>
   * <li><b>Common property fields:</b>
   *   <ul>
   *   <li><code>label</code>: Must be a non-empty string.</li>
   *   <li><code>description</code>: Must be a non-empty string.</li>
   *   <li><code>isMandatory</code>: Must be a boolean if present.</li>
   *   <li><code>type</code>: Must be defined and one of: <code>select</code>,
   *      <code>string</code>, <code>number</code>, <code>boolean</code>.</li>
   *   </ul>
   * </li>
   * <li><b>Type-specific validation:</b>
   *   <ul>
   *   <li><b>Select properties:</b>
   *     <ul>
   *     <li>Must have an <code>items</code> object with at least one
   *        entry.</li>
   *     <li>Each item must be either a string (description) or an object with
   *        <code>platforms</code> array and <code>message</code> string.</li>
   *     <li>Non-mandatory properties must have a default value.</li>
   *     <li>Default values must be non-empty strings present in the items
   *        list.</li>
   *     </ul>
   *   </li>
   *   <li><b>String properties:</b> Default value must be a non-empty string
   *      if present.</li>
   *   <li><b>Number properties:</b> Default value must be a number if
   *      present.</li>
   *   <li><b>Boolean properties:</b> Default value must be a boolean if
   *      present.</li>
   *   </ul>
   * </li>
   * </ol>
   *
   * This validation ensures that templates are correctly configured before
   * use, preventing runtime errors during property processing and interactive
   * prompting. Any validation failure throws a configuration error with a
   * descriptive message indicating the specific problem.
   *
   * @throws {@link ConfigurationError}
   * If a property definition is invalid.
   */
  protected _validatePropertiesDefinitions(): void {
    checkDefinition(
      isObject(this.propertiesDefinitions),
      'propertiesDefinitions is not an object.'
    )

    checkDefinition(
      Object.keys(this.propertiesDefinitions).length > 0,
      'propertiesDefinitions is an empty object.'
    )

    for (const [key, val] of Object.entries(this.propertiesDefinitions)) {
      checkDefinition(
        isString(val.label),
        `Property '${key}' must have a string label`
      )
      checkDefinition(
        val.label.trim() !== '',
        `Property '${key}' has an empty label`
      )

      checkDefinition(
        isString(val.description),
        `Property '${key}' must have a string description`
      )
      checkDefinition(
        val.description.trim() !== '',
        `Property '${key}' has an empty description`
      )

      if (val.isMandatory !== undefined) {
        checkDefinition(
          isBoolean(val.isMandatory),
          `Property '${key}' has a non boolean isMandatory value.`
        )
      }

      checkDefinition(
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        val.type !== undefined,
        `Property '${key}' has no type defined.`
      )

      switch (val.type) {
        case 'select':
          checkDefinition(
            val.items !== undefined,
            `Property '${key}' of type 'select' has no items.`
          )

          checkDefinition(
            isObject(val.items),
            `Property '${key}' of type 'select' has invalid items.`
          )

          checkDefinition(
            Object.keys(val.items).length !== 0,
            `Property '${key}' of type 'select' has no items.`
          )

          for (const [ikey, ival] of Object.entries(val.items)) {
            checkDefinition(
              isString(ival) ||
                (isObject(ival) &&
                  Array.isArray((ival as InitTemplateItemValue).platforms) &&
                  isString((ival as InitTemplateItemValue).message)),
              `Property '${key}' has invalid item '${ikey}'.`
            )
          }

          if (!val.isMandatory) {
            checkDefinition(
              val.default !== undefined,
              `Property '${key}' of type 'select' ` +
                `must have a default value if not mandatory.`
            )
          }

          if (val.default !== undefined) {
            checkDefinition(
              isString(val.default),
              `Property '${key}' has a non string default value.`
            )

            checkDefinition(
              val.default.trim() !== '',
              `Property '${key}' has an empty default value.`
            )
          }

          if (val.default !== undefined) {
            checkDefinition(
              Object.keys(val.items).includes(val.default),
              `Property '${key}' has a default value not in items list.`
            )
          }
          break

        case 'string':
          if (val.default !== undefined) {
            checkDefinition(
              isString(val.default),
              `Property '${key}' has a non string default value.`
            )

            checkDefinition(
              val.default.trim() !== '',
              `Property '${key}' has an empty default value.`
            )
          }
          break

        case 'number':
          if (val.default !== undefined) {
            checkDefinition(
              isNumber(val.default),
              `Property '${key}' has a non number default value.`
            )
          }
          break

        case 'boolean':
          if (val.default !== undefined) {
            checkDefinition(
              isBoolean(val.default),
              `Property '${key}' has a non boolean default value.`
            )
          }
          break

        default:
          throw new ConfigurationError(
            `Property '${key}' has unsupported type '${String(val.type)}'.`
          )
      }
    }
  }
}

// ----------------------------------------------------------------------------
