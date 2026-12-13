/**
 * A Node.js TypeScript module with the core code for <b>xpm</b> and
 * <b>xpm enabled</b> projects.
 *
 * @remarks
 * This library groups together various classes and functions used in common
 * by <b>xpm</b> and the Visual Studio Code extension.
 *
 * The main functionality is to manage actions and build configurations,
 * especially those defined using Liquid templates.
 *
 * <h3>The Lazy Evaluation Mechanism</h3>
 *
 * Actions ({@link Actions}) and build configurations
 * ({@link BuildConfigurations}) implement a two-step lazy evaluation
 * process to avoid unnecessary operations:
 *
 * <ol>
 * <li><b>Name Expansion:</b> During collection initialisation, only
 *    the matrix of
 *    options is evaluated for each template, expanding template names into
 *    concrete action or configuration names without processing their
 * content.</li>
 * <li><b>Content Evaluation:</b> Later, when an action or build
 *    configuration is  actually accessed and initialised (via
 *    <code>Action.initialise()</code>
 *    or <code>BuildConfiguration.initialise()</code>), the template
 *    is fully
 *    evaluated and Liquid substitutions are performed.</li>
 * </ol>
 *
 * This approach ensures that only items that are actually used incur the cost
 * of template evaluation and variable substitution, significantly improving
 * performance for projects with many actions or configurations.
 *
 * @packageDocumentation
 */
export { chmodRecursively } from './functions/chmod-recursively.js';
export { isObject, isString } from './functions/is-something.js';
export { ConfigurationError, InputError, JsonSyntaxError, OutputError, PrerequisitesError, TemplateError, } from './classes/errors.js';
export { InitTemplateBase } from './classes/init-template-base.js';
export type { InitTemplateConstructorParameters } from './classes/init-template-base.js';
export { Action, Actions } from './classes/actions.js';
export type { ActionConstructorParameters, ActionsConstructorParameters, } from './classes/actions.js';
export { BuildConfiguration, BuildConfigurations, } from './classes/build-configurations.js';
export type { BuildConfigurationConstructorParameters, BuildConfigurationsConstructorParameters, } from './classes/build-configurations.js';
export { LiquidEngine } from './classes/liquid-engine.js';
export { DataModel } from './classes/data-model.js';
export type { DataModelConstructorParameters } from './classes/data-model.js';
export { Package } from './classes/package.js';
export type { PackageConstructorParameters } from './classes/package.js';
export { PlatformDetector } from './classes/platform-detector.js';
export type { PlatformInfo, PlatformInfoOptions, } from './classes/platform-detector.js';
export { Policies } from './classes/policies.js';
export type { PoliciesConstructorParameters } from './classes/policies.js';
export { getPlatformKey } from './functions/utils.js';
export type { LiquidSubstitutionsStrings, LiquidSubstitutionsVariables, } from './data/substitutions-variables.js';
export type { JsonAction, JsonActionContent, JsonActionTemplate, JsonActions, JsonBuildConfiguration, JsonBuildConfigurationContent, JsonBuildConfigurationInherits, JsonBuildConfigurationTemplate, JsonBuildConfigurations, JsonDependencies, JsonDependenciesContent, JsonDependencyExtended, JsonNpmPackage, JsonPackageSpecifier, JsonProperties, JsonPropertyValue, JsonScripts, JsonTemplateMatrix, JsonTemplateMatrixContent, JsonXpack, JsonXpmBinaries, JsonXpmBinariesPlatforms, JsonXpmPackage, JsonXpmPlatformFile, } from './types/json.js';
export type { InitTemplateItemValue, InitTemplateItems, InitTemplatePlatform, InitTemplatePropertiesDefinition, InitTemplatePropertiesDefinitions, InitTemplateSubstitutionsVariables, InitTemplateType, } from './types/xpm-init-template.js';
export type { ActionCommands, Config, Context } from './types/xpm.js';
//# sourceMappingURL=index.d.ts.map