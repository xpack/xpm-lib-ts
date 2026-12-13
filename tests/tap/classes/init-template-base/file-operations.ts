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
import { fileURLToPath } from 'node:url'
import * as path from 'node:path'
import * as fs from 'node:fs/promises'

// ----------------------------------------------------------------------------

// https://www.npmjs.com/package/tap
import t from 'tap'

import { Logger } from '@xpack/logger'

// ----------------------------------------------------------------------------

import * as xpm from '../../../../src/index.js'
import { policies } from '../../../helpers/policies.js'

// ============================================================================

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const fixturesFolderPath = path.join(
  path.dirname(path.dirname(path.dirname(__dirname))),
  'fixtures'
)

const mockProcess: NodeJS.Process = {
  env: {},
} as unknown as NodeJS.Process

// const mockContext: xpm.Context = {
//   log: new Logger({ level: 'info' }),
//   config: {
//     projectName: 'test-project',
//     properties: {
//       stringProp: 'a string',
//     },
//     cwd: process.cwd(),
//   },
// }

const propertiesDefinitions: xpm.InitTemplatePropertiesDefinitions = {
  stringProp: {
    label: 'String Property',
    description: 'A string property for testing',
    type: 'string',
    default: 'defaultString',
  },
}

// class XpmInitTemplate extends xpm.InitTemplateBase {
//   async generate(): Promise<void> {}
// }

// ----------------------------------------------------------------------------

await t.test(
  'InitTemplateBase - copy files and folders',
  async (t): Promise<void> => {
    class XpmInitTemplate extends xpm.InitTemplateBase {
      async generate(): Promise<void> {
        t.ok(true, 'generate() called')

        const temporaryFolderPath = await fs.mkdtemp(
          path.join(os.tmpdir(), 'copy-')
        )

        const destinationFolderPath = path.join(temporaryFolderPath, 'output')
        const destinationFilePath = path.join(
          destinationFolderPath,
          'hello-liquid.txt'
        )

        await this.copyFile({
          sourceFileRelativePath: 'hello-liquid.txt',
          destinationFilePath,
        })

        let fileContent = await fs.readFile(destinationFilePath, 'utf-8')
        t.match(
          fileContent,
          'Hello, {{ projectName }}!',
          'file content is correct'
        )

        await this.copyFolder({
          sourceFolderRelativePath: 'copy',
          destinationFolderPath,
        })

        fileContent = await fs.readFile(
          path.join(destinationFolderPath, 'file1.md'),
          'utf-8'
        )
        t.match(fileContent, '# file1.md', 'file1.md content is correct')

        fileContent = await fs.readFile(
          path.join(destinationFolderPath, 'subfolder', 'file2.md'),
          'utf-8'
        )
        t.match(fileContent, '# file2.md', 'file2.md content is correct')

        await fs.rm(temporaryFolderPath, { recursive: true, force: true })
      }
    }

    const mockContext: xpm.Context = {
      log: new Logger({ level: 'silent' }),
      config: {
        projectName: 'test-project',
        properties: {
          stringProp: 'a string',
        },
        cwd: process.cwd(),
      },
      rootPath: '/my/root',
    }

    const template = new XpmInitTemplate({
      context: mockContext,
      templatesFolderPath: path.join(fixturesFolderPath, 'template'),
      propertiesDefinitions,
      process: mockProcess,
      policies,
    })

    const exitCode = await template.run()
    t.equal(exitCode, 0, 'exit code is 0')
  }
)

// ----------------------------------------------------------------------------

await t.test('InitTemplateBase - render()', async (t): Promise<void> => {
  class XpmInitTemplate extends xpm.InitTemplateBase {
    async generate(): Promise<void> {
      t.ok(true, 'generate() called')

      const temporaryFolderPath = await fs.mkdtemp(
        path.join(os.tmpdir(), 'render-')
      )

      const sourceFilePath = path.join(
        this.templatesFolderPath,
        'hello-liquid.txt'
      )
      const destinationFilePath = path.join(
        temporaryFolderPath,
        'output',
        'hello.txt'
      )

      await this.render({
        sourceFilePath,
        destinationFilePath,
        substitutionsVariables: { projectName: 'Test', properties: {} },
      })

      const renderedContent = await fs.readFile(destinationFilePath, 'utf-8')
      t.match(renderedContent, 'Hello, Test!', 'rendered content is correct')

      await t.rejects(
        () =>
          this.render({
            sourceFilePath,
            destinationFilePath,
            substitutionsVariables: { noProjectName: 'Test', properties: {} },
          }),
        {
          constructor: xpm.TemplateError,
          message: /undefined variable/,
        },
        'throws TemplateError with "undefined variable"'
      )

      await t.rejects(
        () =>
          this.render({
            sourceFilePath: path.join(temporaryFolderPath, 'no-such-template'),
            destinationFilePath,
            substitutionsVariables: { properties: {} },
          }),
        { constructor: xpm.OutputError, message: /ENOENT/ },
        'throws OutputError for a missing template'
      )

      this.engine.renderFile = async () =>
        // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
        await Promise.reject('not an Error')

      try {
        await this.render({
          sourceFilePath,
          destinationFilePath,
          substitutionsVariables: { properties: {} },
        })
        t.fail('should have thrown')
      } catch (error) {
        t.equal(error, 'not an Error', 'does not swallow unknown values')
      }

      await fs.rm(temporaryFolderPath, { recursive: true, force: true })
    }
  }

  const mockContext: xpm.Context = {
    log: new Logger({ level: 'silent' }),
    config: {
      projectName: 'test-project',
      properties: {
        stringProp: 'a string',
      },
      cwd: process.cwd(),
    },
    rootPath: '/my/root',
  }

  const template = new XpmInitTemplate({
    context: mockContext,
    templatesFolderPath: path.join(fixturesFolderPath, 'template'),
    propertiesDefinitions,
    process: mockProcess,
    policies,
  })

  const exitCode = await template.run()
  t.equal(exitCode, 0, 'exit code is 0')
})

// ----------------------------------------------------------------------------

t.test('InitTemplateBase - copyFile() assertions', (t): void => {
  class XpmInitTemplate extends xpm.InitTemplateBase {
    async generate(): Promise<void> {
      t.ok(true, 'generate() called')

      await t.rejects(
        () =>
          this.copyFile({
            sourceFileRelativePath: undefined as unknown as string,
            destinationFilePath: '/output/file.txt',
          }),
        {
          name: 'AssertionError',
          message: /sourceFileRelativePath is required/,
        },
        'throws AssertionError with "sourceFileRelativePath is required"'
      )

      await t.rejects(
        () =>
          this.copyFile({
            sourceFileRelativePath: '',
            destinationFilePath: '/output/file.txt',
          }),
        {
          name: 'AssertionError',
          message: /sourceFileRelativePath is required/,
        },
        'throws AssertionError with empty sourceFileRelativePath'
      )

      await t.rejects(
        () =>
          this.copyFile({
            sourceFileRelativePath: 'file.txt',
            destinationFilePath: '',
          }),
        {
          name: 'AssertionError',
          message: /destinationFilePath is required/,
        },
        'throws AssertionError with "destinationFilePath is required"'
      )
    }
  }

  const mockContext: xpm.Context = {
    log: new Logger({ level: 'silent' }),
    config: {
      projectName: 'test-project',
      properties: {
        stringProp: 'a string',
      },
      cwd: process.cwd(),
    },
    rootPath: '/my/root',
  }

  const template = new XpmInitTemplate({
    context: mockContext,
    templatesFolderPath: path.join(fixturesFolderPath, 'template'),
    propertiesDefinitions,
    process: mockProcess,
    policies,
  })

  template.run().then(
    () => {
      t.pass('run completed successfully')
      t.end()
    },
    (error) => {
      t.fail(`run failed: ${String(error)}`)
      t.end()
    }
  )
})

await t.test(
  'InitTemplateBase - copyFolder() assertions',
  async (t): Promise<void> => {
    class XpmInitTemplate extends xpm.InitTemplateBase {
      async generate(): Promise<void> {
        t.ok(true, 'generate() called')

        await t.rejects(
          () =>
            this.copyFolder({
              sourceFolderRelativePath: undefined as unknown as string,
              destinationFolderPath: '/output',
            }),
          {
            name: 'AssertionError',
            message: /sourceFolderRelativePath is required/,
          },
          'throws AssertionError with "sourceFolderRelativePath is required"'
        )

        await t.rejects(
          () =>
            this.copyFolder({
              sourceFolderRelativePath: '',
              destinationFolderPath: '/output',
            }),
          {
            name: 'AssertionError',
            message: /sourceFolderRelativePath is required/,
          },
          'throws AssertionError with empty sourceFolderRelativePath'
        )

        await t.rejects(
          () =>
            this.copyFolder({
              sourceFolderRelativePath: 'folder',
              destinationFolderPath: '',
            }),
          {
            name: 'AssertionError',
            message: /destinationFolderPath is required/,
          },
          'throws AssertionError with "destinationFolderPath is required"'
        )
      }
    }

    const mockContext: xpm.Context = {
      log: new Logger({ level: 'silent' }),
      config: {
        projectName: 'test-project',
        properties: {
          stringProp: 'a string',
        },
        cwd: process.cwd(),
      },
      rootPath: '/my/root',
    }

    const template = new XpmInitTemplate({
      context: mockContext,
      templatesFolderPath: path.join(fixturesFolderPath, 'template'),
      propertiesDefinitions,
      process: mockProcess,
      policies,
    })

    await template.run()
    t.pass('run completed successfully')
  }
)

await t.test(
  'InitTemplateBase - render() assertions',
  async (t): Promise<void> => {
    class XpmInitTemplate extends xpm.InitTemplateBase {
      async generate(): Promise<void> {
        t.ok(true, 'generate() called')

        await t.rejects(
          () =>
            this.render({
              sourceFilePath: undefined as unknown as string,
              destinationFilePath: '/output/file.txt',
            }),
          {
            name: 'AssertionError',
            message: /sourceFilePath is required/,
          },
          'throws AssertionError with "sourceFilePath is required"'
        )

        await t.rejects(
          () =>
            this.render({
              sourceFilePath: path.join(
                this.templatesFolderPath,
                'hello-liquid.txt'
              ),
              destinationFilePath: undefined as unknown as string,
            }),
          {
            name: 'AssertionError',
            message: /destinationFilePath is required/,
          },
          'throws AssertionError with "destinationFilePath is required"'
        )
      }
    }

    const mockContext: xpm.Context = {
      log: new Logger({ level: 'silent' }),
      config: {
        projectName: 'test-project',
        properties: {
          stringProp: 'a string',
        },
        cwd: process.cwd(),
      },
      rootPath: '/my/root',
    }

    const template = new XpmInitTemplate({
      context: mockContext,
      templatesFolderPath: path.join(fixturesFolderPath, 'template'),
      propertiesDefinitions,
      process: mockProcess,
      policies,
    })

    const exitCode = await template.run()
    t.equal(exitCode, 0, 'exit code is 0')
  }
)

await t.test(
  'InitTemplateBase - render() without substitutionsVariables',
  async (t): Promise<void> => {
    class XpmInitTemplate extends xpm.InitTemplateBase {
      async generate(): Promise<void> {
        // Do nothing.
      }
    }

    const mockContext: xpm.Context = {
      log: new Logger({ level: 'silent' }),
      config: {
        projectName: 'test-project',
        properties: {
          stringProp: 'a string',
        },
        cwd: process.cwd(),
      },
      rootPath: '/my/root',
    }

    const template = new XpmInitTemplate({
      context: mockContext,
      templatesFolderPath: path.join(fixturesFolderPath, 'template'),
      propertiesDefinitions,
      process: mockProcess,
      policies,
    })

    // Do not call run(), so substitutionsVariables is not initialised.

    const sourceFilePath = path.join(
      template.templatesFolderPath,
      'hello-liquid.txt'
    )
    const destinationFilePath = '/tmp/output.txt'

    await t.rejects(
      () =>
        template.render({
          sourceFilePath,
          destinationFilePath,
        }),
      {
        name: 'AssertionError',
        message: /substitutionsVariables is required/,
      },
      'throws AssertionError with "substitutionsVariables is required"'
    )
  }
)

// ----------------------------------------------------------------------------

// ----------------------------------------------------------------------------

await t.test(
  'InitTemplateBase - destinations are relative to config.cwd',
  async (t): Promise<void> => {
    class XpmInitTemplate extends xpm.InitTemplateBase {
      async generate(): Promise<void> {}
    }

    const folderPath = t.testdir({
      templates: { 'a.md': 'a', sub: { 'b.md': 'b' } },
      project: {},
      elsewhere: {},
      other: {},
    })
    const at = (...names: string[]): string => path.join(folderPath, ...names)

    const template = new XpmInitTemplate({
      context: {
        log: new Logger({ level: 'silent' }),
        config: {
          cwd: at('project'),
          projectName: 'p',
          properties: {},
        } as xpm.Config,
      } as xpm.Context,
      templatesFolderPath: at('templates'),
      propertiesDefinitions,
      process: mockProcess,
      policies,
    })

    const previousFolderPath = process.cwd()
    process.chdir(at('elsewhere'))
    t.teardown(() => {
      process.chdir(previousFolderPath)
    })

    await template.copyFile({ sourceFileRelativePath: 'a.md' })
    await template.copyFolder({ sourceFolderRelativePath: 'sub' })
    await template.render({
      sourceFilePath: 'a.md',
      destinationFilePath: 'c.md',
      substitutionsVariables: {} as xpm.InitTemplateSubstitutionsVariables,
    })
    await template.copyFile({
      sourceFileRelativePath: 'a.md',
      destinationFilePath: at('other', 'd.md'),
    })

    t.same((await fs.readdir(at('project'))).sort(), ['a.md', 'c.md', 'sub'])
    t.same(await fs.readdir(at('project', 'sub')), ['b.md'])
    t.same(await fs.readdir(at('other')), ['d.md'], 'absolute paths are kept')
    t.same(await fs.readdir(at('elsewhere')), [])

    // Restore before the fixture is removed.
    process.chdir(previousFolderPath)
  }
)

// ----------------------------------------------------------------------------

await t.test(
  'InitTemplateBase - existing files and dry run',
  async (t): Promise<void> => {
    class XpmInitTemplate extends xpm.InitTemplateBase {
      async generate(): Promise<void> {}
    }

    const folderPath = t.testdir({
      templates: { 'a.md': 'new', sub: { 'b.md': 'new' } },
      project: { 'a.md': 'user', sub: { 'b.md': 'user' } },
      empty: {},
    })
    const at = (...names: string[]): string => path.join(folderPath, ...names)

    const create = (config: Partial<xpm.Config>): XpmInitTemplate =>
      new XpmInitTemplate({
        context: {
          log: new Logger({ level: 'silent' }),
          config: {
            cwd: at('project'),
            projectName: 'p',
            properties: {},
            ...config,
          } as xpm.Config,
        } as xpm.Context,
        templatesFolderPath: at('templates'),
        propertiesDefinitions,
        process: mockProcess,
        policies,
      })

    const writes = (template: XpmInitTemplate): (() => Promise<void>)[] => [
      () => template.copyFile({ sourceFileRelativePath: 'a.md' }),
      () => template.copyFolder({ sourceFolderRelativePath: 'sub' }),
      () =>
        template.render({
          sourceFilePath: 'a.md',
          destinationFilePath: 'a.md',
          substitutionsVariables: {} as xpm.InitTemplateSubstitutionsVariables,
        }),
    ]
    const content = async (...names: string[]): Promise<string> =>
      await fs.readFile(at(...names), 'utf8')

    // The dry run reports the existing files too.
    for (const config of [{}, { isDryRun: true }]) {
      for (const write of writes(create(config))) {
        await t.rejects(write, {
          constructor: xpm.OutputError,
          message: /already exists and was not overwritten/,
        })
      }
    }
    t.equal(await content('project', 'a.md'), 'user')
    t.equal(await content('project', 'sub', 'b.md'), 'user')

    for (const write of writes(create({ cwd: at('empty'), isDryRun: true }))) {
      await write()
    }
    t.same(await fs.readdir(at('empty')), [], 'dry run writes nothing')

    for (const write of writes(create({ doForce: true, isDryRun: true }))) {
      await write()
    }
    t.equal(await content('project', 'a.md'), 'user')
    t.equal(await content('project', 'sub', 'b.md'), 'user')

    for (const write of writes(create({ doForce: true }))) {
      await write()
    }
    t.equal(await content('project', 'a.md'), 'new')
    t.equal(await content('project', 'sub', 'b.md'), 'new')
  }
)
