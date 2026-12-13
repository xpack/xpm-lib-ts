import assert from 'node:assert';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import semver from 'semver';
import { ConfigurationError, InputError, PrerequisitesError } from './errors.js';
import { isString } from '../functions/is-something.js';
import { getErrorMessage, hasLiquidSyntax } from '../functions/utils.js';
export class Package {
    packageFolderPath;
    jsonPackage;
    _log;
    constructor({ packageFolderPath, log }) {
        assert(packageFolderPath && path.isAbsolute(packageFolderPath), `packageFolderPath must be an absolute path, got: ${packageFolderPath}`);
        this._log = log;
        this.packageFolderPath = packageFolderPath;
        log.trace(`${Package.name}(${packageFolderPath})`);
    }
    async readPackageDotJson({ withThrow = false, } = {}) {
        const jsonFilePath = path.join(this.packageFolderPath, 'package.json');
        let fileContent;
        try {
            fileContent = await fs.readFile(jsonFilePath);
        }
        catch (error) {
            this.jsonPackage = undefined;
            if (withThrow) {
                if (error instanceof Error) {
                    this._log.trace(error.message);
                }
                throw new InputError(`no package.json in folder ‘${this.packageFolderPath}’`, { cause: error });
            }
            else {
                return undefined;
            }
        }
        try {
            this.jsonPackage = JSON.parse(fileContent.toString().replace(/^\uFEFF/, ''));
        }
        catch (error) {
            this.jsonPackage = undefined;
            if (withThrow) {
                const reason = getErrorMessage(error);
                this._log.trace(reason);
                throw new InputError(`invalid package.json in folder ‘${this.packageFolderPath}’: ` +
                    reason, { cause: error });
            }
            else {
                return undefined;
            }
        }
        return this.jsonPackage;
    }
    async rewritePackageDotJson(jsonPackage) {
        const log = this._log;
        assert(jsonPackage, 'jsonPackage is required');
        let filePath = path.join(this.packageFolderPath, 'package.json');
        let previousContent = '';
        let mode;
        try {
            filePath = await fs.realpath(filePath);
            await fs.access(filePath, fs.constants.W_OK);
            mode = (await fs.stat(filePath)).mode;
            previousContent = await fs.readFile(filePath, 'utf8');
        }
        catch (error) {
            if (error.code !== 'ENOENT') {
                throw error;
            }
        }
        const indentation = /^[ \t]+/m.exec(previousContent)?.[0] ?? '  ';
        const endOfLine = previousContent.includes('\r\n') ? '\r\n' : '\n';
        const jsonString = (JSON.stringify(jsonPackage, null, indentation) + '\n').replaceAll('\n', endOfLine);
        log.trace(`write filePath: '${filePath}'`);
        const temporaryFilePath = `${filePath}.${randomUUID()}.tmp`;
        try {
            await fs.writeFile(temporaryFilePath, jsonString, {
                flag: 'wx',
                flush: true,
            });
            if (mode !== undefined) {
                await fs.chmod(temporaryFilePath, mode);
            }
            await fs.rename(temporaryFilePath, filePath);
        }
        catch (error) {
            await fs.rm(temporaryFilePath, { force: true });
            throw error;
        }
    }
    isNpmPackage() {
        const jsonPackage = this.jsonPackage;
        if (!jsonPackage) {
            return false;
        }
        if (typeof jsonPackage.name !== 'string' ||
            typeof jsonPackage.version !== 'string') {
            return false;
        }
        const name = jsonPackage.name.trim();
        if (name.length === 0) {
            return false;
        }
        const version = jsonPackage.version.trim();
        if (version.length === 0) {
            return false;
        }
        return true;
    }
    isXpmPackage() {
        const jsonPackage = this.jsonPackage;
        if (!this.isNpmPackage()) {
            return false;
        }
        if (jsonPackage?.xpack === undefined) {
            return false;
        }
        return true;
    }
    isBinaryXpmPackage() {
        const jsonPackage = this.jsonPackage;
        if (!this.isXpmPackage()) {
            return false;
        }
        const xpack = jsonPackage?.xpack;
        assert(xpack, 'xpack is checked by isXpmPackage()');
        if (xpack.executables ?? xpack.bin) {
            if (!xpack.binaries) {
                throw new ConfigurationError("doesn't look like a proper binary xpm package, " +
                    'package.json has no "xpack.binaries"');
            }
            if (!xpack.binaries.platforms) {
                throw new ConfigurationError("doesn't look like a proper binary xpm package, " +
                    'package.json has no "xpack.binaries.platforms"');
            }
            return true;
        }
        if (xpack.binaries) {
            if (!xpack.binaries.platforms) {
                throw new ConfigurationError("doesn't look like a proper binary xpm package, " +
                    'package.json has no "xpack.binaries.platforms"');
            }
            throw new ConfigurationError("doesn't look like a proper binary xpm package, " +
                'package.json has no "xpack.executables"');
        }
        return false;
    }
    isNodeModule() {
        const jsonPackage = this.jsonPackage;
        if (!this.isNpmPackage()) {
            return false;
        }
        if (jsonPackage?.xpack) {
            return false;
        }
        return true;
    }
    isBinaryNodeModule() {
        const jsonPackage = this.jsonPackage;
        if (!this.isNodeModule()) {
            return false;
        }
        if (jsonPackage?.bin === undefined) {
            return false;
        }
        return true;
    }
    hasNpmScripts() {
        const jsonPackage = this.jsonPackage;
        if (jsonPackage?.scripts !== undefined &&
            Object.keys(jsonPackage.scripts).length > 0) {
            return true;
        }
        return false;
    }
    hasXpmActions() {
        const json = this.jsonPackage;
        try {
            if (json?.xpack?.actions !== undefined &&
                Object.keys(json.xpack.actions).length > 0) {
                return true;
            }
            if (json?.xpack?.buildConfigurations !== undefined &&
                Object.keys(json.xpack.buildConfigurations).length > 0) {
                for (const [buildConfigurationName, buildConfiguration,] of Object.entries(json.xpack.buildConfigurations)) {
                    if (hasLiquidSyntax(buildConfigurationName)) {
                        const buildConfigurationTemplate = buildConfiguration;
                        if (buildConfigurationTemplate.template.actions !== undefined &&
                            Object.keys(buildConfigurationTemplate.template.actions).length >
                                0) {
                            return true;
                        }
                    }
                    else {
                        const buildConfigurationContent = buildConfiguration;
                        if (buildConfigurationContent.actions !== undefined &&
                            Object.keys(buildConfigurationContent.actions).length > 0) {
                            return true;
                        }
                    }
                }
            }
        }
        catch (error) {
        }
        return false;
    }
    getMinimumXpmRequired() {
        const log = this._log;
        const jsonPackage = this.jsonPackage;
        log.trace(`${Package.name}.getMinimumXpmRequired()`);
        const version = jsonPackage?.xpack?.minimumXpmRequired;
        if (version === undefined) {
            return undefined;
        }
        if (!isString(version)) {
            return undefined;
        }
        return version.replace(/-.*$/, '');
    }
    async checkMinimumXpmRequired({ xpmRootFolderPath, }) {
        const log = this._log;
        const jsonPackage = this.jsonPackage;
        log.trace(`${Package.name}.checkMinimumXpmRequired()`);
        if (!this.isXpmPackage()) {
            return undefined;
        }
        const minimumXpmRequired = this.getMinimumXpmRequired();
        if (!minimumXpmRequired) {
            log.trace('minimumXpmRequired not used, no checks');
            return undefined;
        }
        log.trace(`minimumXpmRequired: ${minimumXpmRequired}`);
        if (!semver.valid(minimumXpmRequired)) {
            const value = String(jsonPackage?.xpack?.minimumXpmRequired);
            throw new ConfigurationError(`minimumXpmRequired "${value}" is not a valid version`);
        }
        let jsonXpmCliPackage;
        try {
            const cliXpmPackage = new Package({
                log,
                packageFolderPath: xpmRootFolderPath,
            });
            jsonXpmCliPackage = await cliXpmPackage.readPackageDotJson({
                withThrow: true,
            });
        }
        catch (error) {
            if (error instanceof Error) {
                log.trace(error.message);
            }
            else {
                log.trace(error);
            }
            return undefined;
        }
        assert(jsonXpmCliPackage, 'jsonXpmCliPackage is required');
        log.trace(jsonXpmCliPackage.version);
        if (!jsonXpmCliPackage.version) {
            return undefined;
        }
        const xpmVersion = semver.clean(jsonXpmCliPackage.version.replace(/-.*$/, ''));
        if (!xpmVersion) {
            return undefined;
        }
        if (semver.lt(xpmVersion, minimumXpmRequired)) {
            assert(jsonPackage?.name, 'jsonPackage.name is required');
            throw new PrerequisitesError(`package '${jsonPackage.name}' ` +
                `requires xpm v${minimumXpmRequired} or later, please upgrade`);
        }
        return minimumXpmRequired;
    }
    parsePackageSpecifier({ npmPackageSpecifier, }) {
        assert(npmPackageSpecifier, 'npmPackageSpecifier is required');
        const log = this._log;
        let scope;
        let name;
        let version;
        let nameAndVersion = npmPackageSpecifier;
        if (npmPackageSpecifier.startsWith('@')) {
            const slash = npmPackageSpecifier.indexOf('/');
            if (slash < 0) {
                scope = npmPackageSpecifier;
                nameAndVersion = undefined;
            }
            else {
                scope = npmPackageSpecifier.slice(0, slash);
                nameAndVersion = npmPackageSpecifier.slice(slash + 1);
            }
        }
        if (nameAndVersion !== undefined) {
            const at = nameAndVersion.indexOf('@');
            if (at < 0) {
                name = nameAndVersion;
            }
            else {
                name = nameAndVersion.slice(0, at);
                version = nameAndVersion.slice(at + 1);
            }
        }
        if (scope === '@' ||
            name === '' ||
            version === '' ||
            (scope !== undefined && name?.includes('/'))) {
            throw new InputError(`'${npmPackageSpecifier}' not a package name`);
        }
        log.trace(`${npmPackageSpecifier} => ` +
            `${scope ?? '?'} ${name ?? '?'} ${version ?? '?'}`);
        return { scope, name, version };
    }
}
//# sourceMappingURL=package.js.map