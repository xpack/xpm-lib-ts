import semver from 'semver';
import { ConfigurationError } from './errors.js';
export class Policies {
    minVersion = '0.0.0';
    shareNpmDependencies = false;
    nonHierarchicalLocalXpacksFolder = false;
    onlyStringDependencies = false;
    singleParameterXpmInitTemplate = false;
    topPropertiesXpmInitTemplate = false;
    constructor({ minVersion, log }) {
        log.trace(`${Policies.name}({minVersion: ${String(minVersion)}})`);
        if (minVersion) {
            const version = semver.valid(minVersion);
            if (version === null) {
                throw new ConfigurationError(`minimumXpmRequired "${minVersion}" is not a valid version`);
            }
            this.minVersion = version;
            this.shareNpmDependencies = semver.lt(this.minVersion, '0.14.0');
            this.nonHierarchicalLocalXpacksFolder = semver.lt(this.minVersion, '0.16.0');
            this.onlyStringDependencies = semver.lt(this.minVersion, '0.16.0');
            this.singleParameterXpmInitTemplate = semver.lt(this.minVersion, '0.22.0');
            this.topPropertiesXpmInitTemplate = semver.lt(this.minVersion, '0.23.0');
        }
        log.trace('policies:', this);
    }
}
//# sourceMappingURL=policies.js.map