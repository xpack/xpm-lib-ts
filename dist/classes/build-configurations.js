import assert from 'node:assert';
import * as path from 'node:path';
import * as os from 'node:os';
import { filterPath } from '../functions/filter-paths.js';
import { isJsonObject, isString } from '../functions/is-something.js';
import { getErrorMessage, hasLiquidSyntax } from '../functions/utils.js';
import { performSubstitutions } from '../functions/perform-substitutions.js';
import { Actions } from './actions.js';
import { buildFolderRelativePathPropertyName } from './data-model.js';
import { ConfigurationError } from './errors.js';
import { TemplateExpander } from './template-expander.js';
import { splitLines } from '../functions/split-lines.js';
const initialisationQueues = new WeakMap();
export class BuildConfigurations {
    log;
    engine;
    substitutionsVariables;
    jsonBuildConfigurations;
    _buildConfigurationsMap = new Map();
    _jsonBuildConfigurationsNamesMap = new Map();
    _namesSet = new Set();
    _isInitialised = false;
    _names = [];
    _pendingInitialisation;
    constructor({ engine, substitutionsVariables, jsonBuildConfigurations, log, }) {
        assert(log, 'log is required');
        assert(engine, 'engine is required');
        assert(substitutionsVariables, 'substitutionsVariables is required');
        log.trace(`${BuildConfigurations.name}()`);
        this.log = log;
        this.engine = engine;
        this.substitutionsVariables = substitutionsVariables;
        this.jsonBuildConfigurations = jsonBuildConfigurations ?? {};
    }
    async initialise() {
        if (this._pendingInitialisation !== undefined) {
            await this._pendingInitialisation;
            return false;
        }
        this._pendingInitialisation = this._performInitialisation();
        try {
            return await this._pendingInitialisation;
        }
        finally {
            this._pendingInitialisation = undefined;
        }
    }
    async _performInitialisation() {
        const log = this.log;
        if (this._isInitialised) {
            log.trace(`${BuildConfigurations.name}.initialise() again`);
            return false;
        }
        this._namesSet.clear();
        log.trace(`${BuildConfigurations.name}.initialise()`);
        for (const [buildConfigurationName, jsonBuildConfiguration,] of Object.entries(this.jsonBuildConfigurations)) {
            if (hasLiquidSyntax(buildConfigurationName)) {
                await this._processTemplate({
                    buildConfigurationName,
                    jsonBuildConfigurationTemplate: jsonBuildConfiguration,
                });
            }
            else {
                if (this._namesSet.has(buildConfigurationName)) {
                    throw new ConfigurationError(`build configuration name ` +
                        `"${buildConfigurationName}" already defined`);
                }
                else {
                    this._buildConfigurationsMap.set(buildConfigurationName, undefined);
                    this._jsonBuildConfigurationsNamesMap.set(buildConfigurationName, buildConfigurationName);
                    this._namesSet.add(buildConfigurationName);
                }
            }
        }
        const names = Array.from(this._buildConfigurationsMap.keys());
        this._names = Object.freeze(names);
        log.trace(`${BuildConfigurations.name}.initialise() =>`, names);
        this._isInitialised = true;
        return true;
    }
    get size() {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing size');
        return this._buildConfigurationsMap.size;
    }
    get isEmpty() {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing isEmpty');
        return this._buildConfigurationsMap.size === 0;
    }
    get names() {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing names');
        return this._names;
    }
    getJsonName(buildConfigurationName) {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing getJsonName()');
        const name = this._jsonBuildConfigurationsNamesMap.get(buildConfigurationName);
        if (name === undefined) {
            throw new ConfigurationError(`build configuration "${buildConfigurationName}" does not exist`);
        }
        return name;
    }
    hasJson(buildConfigurationName) {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing hasJson()');
        return this._jsonBuildConfigurationsNamesMap.has(buildConfigurationName);
    }
    getJson(buildConfigurationName) {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing getJson()');
        const jsonBuildConfiguration = this.jsonBuildConfigurations[this.getJsonName(buildConfigurationName)];
        assert(jsonBuildConfiguration, 'jsonBuildConfiguration must be defined for a known name');
        return jsonBuildConfiguration;
    }
    isHidden(buildConfigurationName) {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing isHidden()');
        const jsonBuildConfigurationName = this.getJsonName(buildConfigurationName);
        if (jsonBuildConfigurationName.includes('{{')) {
            const jsonBuildConfigurationTemplate = this.jsonBuildConfigurations[jsonBuildConfigurationName];
            return jsonBuildConfigurationTemplate.template.hidden ?? false;
        }
        const jsonBuildConfigurationContent = this.jsonBuildConfigurations[jsonBuildConfigurationName];
        assert(jsonBuildConfigurationContent, 'jsonBuildConfigurationContent must be defined for a known name');
        return jsonBuildConfigurationContent.hidden ?? false;
    }
    has(buildConfigurationName) {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing has()');
        return this._buildConfigurationsMap.has(buildConfigurationName);
    }
    get(buildConfigurationName) {
        assert(this._isInitialised, 'BuildConfigurations collection must be initialised before ' +
            'accessing get()');
        const log = this.log;
        log.trace(`${BuildConfigurations.name}.get(${buildConfigurationName})`);
        let buildConfiguration = this._buildConfigurationsMap.get(buildConfigurationName);
        if (buildConfiguration === undefined) {
            const jsonBuildConfigurationName = this.getJsonName(buildConfigurationName);
            const jsonBuildConfiguration = this.jsonBuildConfigurations[jsonBuildConfigurationName] ?? {};
            buildConfiguration = new BuildConfiguration({
                buildConfigurationName,
                jsonBuildConfiguration,
                parentBuildConfigurations: this,
            });
            this._buildConfigurationsMap.set(buildConfigurationName, buildConfiguration);
        }
        return buildConfiguration;
    }
    async _processTemplate({ buildConfigurationName, jsonBuildConfigurationTemplate, }) {
        try {
            const expandedBuildConfigurationsMap = await this._expandTemplateBuildConfigurations({
                buildConfigurationName,
                jsonBuildConfigurationTemplate,
            });
            for (const [expandedBuildConfigurationName, expandedBuildConfiguration,] of expandedBuildConfigurationsMap) {
                if (this._namesSet.has(expandedBuildConfigurationName)) {
                    throw new ConfigurationError(`duplicate build configuration name ` +
                        `"${expandedBuildConfigurationName}" ` +
                        `could not be generated from template.`);
                }
                else {
                    this._buildConfigurationsMap.set(expandedBuildConfigurationName, expandedBuildConfiguration);
                    this._jsonBuildConfigurationsNamesMap.set(expandedBuildConfigurationName, buildConfigurationName);
                    this._namesSet.add(expandedBuildConfigurationName);
                }
            }
        }
        catch (error) {
            const message = getErrorMessage(error) +
                ` in buildConfiguration "${buildConfigurationName}"`;
            throw new ConfigurationError(message, { cause: error });
        }
    }
    async _expandTemplateBuildConfigurations({ buildConfigurationName, jsonBuildConfigurationTemplate, }) {
        const log = this.log;
        log.trace(`${BuildConfigurations.name}.` +
            `#expandTemplateBuildConfigurations(${buildConfigurationName})`);
        if (!isJsonObject(jsonBuildConfigurationTemplate.matrix)) {
            throw new ConfigurationError(`buildConfiguration "${buildConfigurationName}" ` +
                `matrix is not an object`);
        }
        if (!isJsonObject(jsonBuildConfigurationTemplate.template)) {
            throw new ConfigurationError(`buildConfiguration "${buildConfigurationName}" ` +
                `template is not a JSON object`);
        }
        const expander = new TemplateExpander({
            engine: this.engine,
            substitutionsVariables: this.substitutionsVariables,
            log: this.log,
        });
        return await expander.expandTemplate({
            templateName: buildConfigurationName,
            matrix: jsonBuildConfigurationTemplate.matrix,
            templateContent: jsonBuildConfigurationTemplate.template,
            templateType: 'buildConfiguration',
            instanceFactory: (expandedName, combination, templateContent, originalTemplateName) => new BuildConfiguration({
                buildConfigurationName: expandedName,
                templateBuildConfigurationName: originalTemplateName,
                jsonBuildConfiguration: templateContent,
                parentBuildConfigurations: this,
                matrixParameters: { ...combination },
            }),
        });
    }
}
export class BuildConfiguration {
    name;
    templateName;
    parentBuildConfigurations;
    _inheritsNames = Object.freeze([]);
    get inheritsNames() {
        return this._inheritsNames;
    }
    isHidden;
    get properties() {
        return this._properties;
    }
    get dependencies() {
        return this._dependencies;
    }
    get devDependencies() {
        return this._devDependencies;
    }
    jsonBuildConfiguration;
    isTemplate;
    _properties = {};
    _dependencies = {};
    _devDependencies = {};
    _log;
    _substitutionsVariables;
    _matrixParameters;
    _actions;
    _buildFolderRelativePath;
    _inheritedNamesSet = new Set();
    _activeInitialisations = 0;
    _isInitialised = false;
    originalName;
    origin;
    constructor({ buildConfigurationName, templateBuildConfigurationName, jsonBuildConfiguration, parentBuildConfigurations, matrixParameters, }) {
        assert(buildConfigurationName, 'buildConfigurationName is required');
        assert(jsonBuildConfiguration, 'jsonBuildConfiguration is required');
        assert(parentBuildConfigurations, 'parentBuildConfigurations is required');
        const log = parentBuildConfigurations.log;
        this._log = log;
        log.trace(`${BuildConfiguration.name}(${buildConfigurationName})`);
        this.name = buildConfigurationName;
        this.jsonBuildConfiguration = jsonBuildConfiguration;
        this.parentBuildConfigurations = parentBuildConfigurations;
        if (matrixParameters !== undefined) {
            this._matrixParameters = matrixParameters;
        }
        if (templateBuildConfigurationName !== undefined) {
            this.templateName = templateBuildConfigurationName;
        }
        this._substitutionsVariables = {
            ...this.parentBuildConfigurations.substitutionsVariables,
        };
        this.isHidden = this.jsonBuildConfiguration.hidden ?? false;
        this.isTemplate = this.templateName !== undefined;
        this.originalName = this.templateName ?? this.name;
        this.origin = Object.freeze([
            'xpack',
            'buildConfigurations',
            this.originalName,
        ]);
    }
    async initialise() {
        const collection = this.parentBuildConfigurations;
        const previous = initialisationQueues.get(collection);
        const result = (previous ?? Promise.resolve()).then(() => this._initialiseInTurn());
        initialisationQueues.set(collection, result.catch(() => undefined));
        return result;
    }
    async _initialiseInTurn() {
        if (!this._isInitialised && this._activeInitialisations === 0) {
            this._inheritedNamesSet.clear();
            this._properties = {};
            this._dependencies = {};
            this._devDependencies = {};
            this._substitutionsVariables = {
                ...this.parentBuildConfigurations.substitutionsVariables,
            };
        }
        this._activeInitialisations++;
        try {
            return await this._performInitialisation();
        }
        finally {
            this._activeInitialisations--;
        }
    }
    async _performInitialisation() {
        const log = this._log;
        log.trace(`${BuildConfiguration.name}.initialise()` + ` @${this.name}`);
        if (this._isInitialised) {
            log.trace(`${BuildConfiguration.name}.initialise()` + ` @${this.name} again`);
            return false;
        }
        log.trace(`${BuildConfiguration.name}.initialise()` + ` @${this.name}`);
        let localJsonBuildConfiguration;
        if (this.isTemplate) {
            localJsonBuildConfiguration = await this._substituteTemplate();
        }
        else {
            localJsonBuildConfiguration = await this._substituteInherits();
        }
        const inheritedActionsMap = await this._processInherits(localJsonBuildConfiguration);
        this._properties = {
            ...this.properties,
            ...localJsonBuildConfiguration.properties,
        };
        assert(this.name, 'buildConfigurationName missing');
        this._substitutionsVariables = {
            ...this.parentBuildConfigurations.substitutionsVariables,
            properties: {
                ...this._substitutionsVariables.properties,
                ...this.properties,
            },
            matrix: this._matrixParameters ?? {},
            configuration: {
                ...localJsonBuildConfiguration,
                name: this.name,
            },
        };
        if (!this.isHidden) {
            this._buildFolderRelativePath = await this._getBuildFolderRelativePath();
            const properties = this._substitutionsVariables.properties;
            properties.buildFolderRelativePath = this._buildFolderRelativePath;
        }
        this._dependencies = {
            ...this.dependencies,
            ...localJsonBuildConfiguration.dependencies,
        };
        this._devDependencies = {
            ...this.devDependencies,
            ...localJsonBuildConfiguration.devDependencies,
        };
        const unsubstitutedDependencies = {
            dependencies: this.dependencies,
            devDependencies: this.devDependencies,
        };
        if (hasLiquidSyntax(JSON.stringify(unsubstitutedDependencies))) {
            let parsedDependencies;
            try {
                parsedDependencies = (await this._substituteStrings({
                    value: unsubstitutedDependencies,
                    substitutionsVariables: this._substitutionsVariables,
                }));
            }
            catch (error) {
                const message = getErrorMessage(error) +
                    ` in buildConfiguration "${this.name}" dependencies`;
                throw new ConfigurationError(message, { cause: error });
            }
            this._dependencies = parsedDependencies.dependencies ?? {};
            this._devDependencies = parsedDependencies.devDependencies ?? {};
        }
        this._actions = new Actions({
            log: this._log,
            engine: this.parentBuildConfigurations.engine,
            substitutionsVariables: this._substitutionsVariables,
            inheritedActionsMap,
            jsonActions: localJsonBuildConfiguration.actions,
            buildConfiguration: this,
        });
        log.trace(`${BuildConfiguration.name}.initialise() `, this.name);
        if (!this.isHidden) {
            log.trace(this.name, 'buildFolderRelativePath =>', this._buildFolderRelativePath);
        }
        log.trace(this.name, 'properties => ', this.properties);
        log.trace(this.name, 'dependencies => ', this.dependencies);
        log.trace(this.name, 'devDependencies => ', this.devDependencies);
        this._isInitialised = true;
        return true;
    }
    get actions() {
        assert(this._isInitialised, 'BuildConfiguration must be initialised before ' + 'accessing actions');
        assert(this._actions !== undefined, 'Actions not initialised');
        return this._actions;
    }
    get buildFolderRelativePath() {
        assert(this._isInitialised, 'BuildConfiguration must be initialised before ' +
            'accessing buildFolderRelativePath');
        if (this.isHidden) {
            throw new ConfigurationError(`hidden build configuration "${this.name}" has no build folder`);
        }
        assert(this._buildFolderRelativePath !== undefined, 'BuildConfiguration _buildFolderRelativePath not initialised');
        return this._buildFolderRelativePath;
    }
    async _substituteTemplate() {
        let localJsonBuildConfiguration;
        if (hasLiquidSyntax(JSON.stringify(this.jsonBuildConfiguration))) {
            const substitutionsVariables = {
                ...this._substitutionsVariables,
                matrix: this._matrixParameters ?? {},
                configuration: {
                    ...this.jsonBuildConfiguration,
                    name: this.name,
                },
            };
            const { actions, ...content } = this.jsonBuildConfiguration;
            try {
                localJsonBuildConfiguration = (await this._substituteStrings({
                    value: content,
                    substitutionsVariables,
                }));
                if (actions !== undefined) {
                    localJsonBuildConfiguration.actions = actions;
                }
            }
            catch (error) {
                const message = getErrorMessage(error) + ` in buildConfiguration "${this.name}"`;
                throw new ConfigurationError(message, { cause: error });
            }
        }
        else {
            localJsonBuildConfiguration = this.jsonBuildConfiguration;
        }
        return localJsonBuildConfiguration;
    }
    async _substituteInherits() {
        let localJsonBuildConfiguration;
        const jsonInherits = this.jsonBuildConfiguration.inherits ?? {};
        if (hasLiquidSyntax(JSON.stringify(jsonInherits))) {
            let substitutedInherits;
            try {
                substitutedInherits = (await this._substituteStrings({
                    value: jsonInherits,
                    substitutionsVariables: {
                        ...this._substitutionsVariables,
                        configuration: {
                            ...this.jsonBuildConfiguration,
                            name: this.name,
                        },
                    },
                }));
            }
            catch (error) {
                const message = getErrorMessage(error) +
                    ` in buildConfiguration "${this.name}" inherits`;
                throw new ConfigurationError(message, { cause: error });
            }
            localJsonBuildConfiguration = {
                ...this.jsonBuildConfiguration,
                inherits: substitutedInherits,
            };
        }
        else {
            localJsonBuildConfiguration = this.jsonBuildConfiguration;
        }
        return localJsonBuildConfiguration;
    }
    async _substituteStrings({ value, substitutionsVariables, }) {
        const substitute = async (input) => hasLiquidSyntax(input)
            ? await performSubstitutions({
                log: this._log,
                engine: this.parentBuildConfigurations.engine,
                input,
                substitutionsVariables,
            })
            : input;
        if (isString(value)) {
            return await substitute(value);
        }
        if (Array.isArray(value)) {
            const elements = value;
            if (elements.every((element) => isString(element)) &&
                elements.some((element) => element.includes('{%'))) {
                const block = await substitute(elements.join('\n'));
                return block.split(/\r?\n/);
            }
            const results = [];
            for (const element of elements) {
                results.push(await this._substituteStrings({
                    value: element,
                    substitutionsVariables,
                }));
            }
            return results;
        }
        if (isJsonObject(value)) {
            const entries = [];
            for (const [key, content] of Object.entries(value)) {
                entries.push([
                    await substitute(key),
                    await this._substituteStrings({
                        value: content,
                        substitutionsVariables,
                    }),
                ]);
            }
            return Object.fromEntries(entries);
        }
        return value;
    }
    _parseInheritsField(localJsonBuildConfiguration) {
        let jsonInherits = [];
        if (isString(localJsonBuildConfiguration.inherits)) {
            jsonInherits = [localJsonBuildConfiguration.inherits];
        }
        else if (Array.isArray(localJsonBuildConfiguration.inherits)) {
            jsonInherits = localJsonBuildConfiguration.inherits;
        }
        else if (isString(localJsonBuildConfiguration.inherit)) {
            jsonInherits = [localJsonBuildConfiguration.inherit];
        }
        else if (Array.isArray(localJsonBuildConfiguration.inherit)) {
            jsonInherits = localJsonBuildConfiguration.inherit;
        }
        if (jsonInherits.length > 0) {
            const joinedInherits = jsonInherits.join(os.EOL);
            return splitLines(joinedInherits);
        }
        return jsonInherits;
    }
    async _processInheritedConfiguration(inheritedBuildConfigurationName, inheritedActionsMap) {
        if (inheritedBuildConfigurationName.trim() === '') {
            return;
        }
        if (!this.parentBuildConfigurations.hasJson(inheritedBuildConfigurationName)) {
            throw new ConfigurationError(`buildConfiguration "${this.name}" ` +
                `inherits from missing "${inheritedBuildConfigurationName}"`);
        }
        if (this._inheritedNamesSet.has(inheritedBuildConfigurationName)) {
            throw new ConfigurationError(`buildConfiguration "${this.name}" ` +
                `inherits from circular reference ` +
                `"${inheritedBuildConfigurationName}"`);
        }
        this._inheritedNamesSet.add(inheritedBuildConfigurationName);
        const inheritedBuildConfiguration = this.parentBuildConfigurations.get(inheritedBuildConfigurationName);
        await inheritedBuildConfiguration._initialiseInTurn();
        this._properties = {
            ...this.properties,
            ...inheritedBuildConfiguration.properties,
        };
        this._dependencies = {
            ...this.dependencies,
            ...inheritedBuildConfiguration.dependencies,
        };
        this._devDependencies = {
            ...this.devDependencies,
            ...inheritedBuildConfiguration.devDependencies,
        };
        await inheritedBuildConfiguration.actions.initialise();
        for (const actionName of inheritedBuildConfiguration.actions.names) {
            const action = inheritedBuildConfiguration.actions.get(actionName);
            inheritedActionsMap.set(actionName, action);
        }
    }
    async _processInherits(localJsonBuildConfiguration) {
        const log = this._log;
        const inheritsNames = this._parseInheritsField(localJsonBuildConfiguration);
        this._inheritsNames = Object.freeze(inheritsNames);
        log.trace(this.name, 'inherits from', this.inheritsNames);
        const inheritedActionsMap = new Map();
        for (const inheritedBuildConfigurationName of new Set(inheritsNames)) {
            await this._processInheritedConfiguration(inheritedBuildConfigurationName, inheritedActionsMap);
        }
        return inheritedActionsMap;
    }
    async _getBuildFolderRelativePath() {
        const log = this._log;
        let folderPath;
        if (buildFolderRelativePathPropertyName in
            this._substitutionsVariables.properties) {
            folderPath = this._substitutionsVariables.properties[buildFolderRelativePathPropertyName];
            if (folderPath !== '') {
                try {
                    const substitutedFolderPath = await performSubstitutions({
                        log,
                        engine: this.parentBuildConfigurations.engine,
                        input: folderPath,
                        substitutionsVariables: this._substitutionsVariables,
                    });
                    return substitutedFolderPath;
                }
                catch (error) {
                    const message = getErrorMessage(error) + ` in buildConfiguration "${this.name}"`;
                    throw new ConfigurationError(message, { cause: error });
                }
            }
        }
        const defaultFolderPath = path.join('build', filterPath(this.name));
        return defaultFolderPath;
    }
}
//# sourceMappingURL=build-configurations.js.map