import * as os from 'node:os';
import * as path from 'node:path';
import * as util from 'node:util';
import * as liquidjs from 'liquidjs';
import { isJsonObject } from '../functions/is-something.js';
import { PROTECT_RAW_KEY, protectBraces, } from '../functions/protect-substitutions.js';
import { getDropNames } from './liquid-drop.js';
import { PlatformDetector } from './platform-detector.js';
import { splitLines } from '../functions/split-lines.js';
export class LiquidEngine extends liquidjs.Liquid {
    platformDetector;
    constructor({ platformDetector = new PlatformDetector(), options = {}, isFileAccessDisabled = false, } = {}) {
        super({
            strictFilters: true,
            strictVariables: true,
            trimTagLeft: false,
            trimTagRight: false,
            trimOutputLeft: false,
            trimOutputRight: false,
            greedy: false,
            lenientIf: true,
            cache: false,
            renderLimit: 1000,
            memoryLimit: 1_000_000,
            ...options,
            ...(isFileAccessDisabled ? { templates: {} } : {}),
        });
        this.platformDetector = platformDetector;
        this._registerRawTag();
        if (isFileAccessDisabled) {
            for (const tag of ['include', 'render', 'layout']) {
                this.registerTag(tag, {
                    parse() {
                        throw new Error(`the "${tag}" tag is not allowed`);
                    },
                    render: () => undefined,
                });
            }
        }
        this.registerFilter('path_basename', (p, ...arg) => path.basename(p, ...arg));
        this.registerFilter('path_dirname', (p) => path.dirname(p));
        this.registerFilter('path_normalize', (p) => path.normalize(p));
        this.registerFilter('path_join', (p, ...args) => path.join(p, ...args));
        this.registerFilter('path_relative', (from, to) => path.relative(from, to));
        this.registerFilter('path_posix_basename', (p, ...arg) => path.posix.basename(p, ...arg));
        this.registerFilter('path_posix_dirname', (p) => path.posix.dirname(p));
        this.registerFilter('path_posix_normalize', (p) => path.posix.normalize(p));
        this.registerFilter('path_posix_join', (p, ...args) => path.posix.join(p, ...args));
        this.registerFilter('path_posix_relative', (from, to) => path.posix.relative(from, to));
        this.registerFilter('path_win32_basename', (p, ...arg) => path.win32.basename(p, ...arg));
        this.registerFilter('path_win32_dirname', (p) => path.win32.dirname(p));
        this.registerFilter('path_win32_normalize', (p) => path.win32.normalize(p));
        this.registerFilter('path_win32_join', (p, ...args) => path.win32.join(p, ...args));
        this.registerFilter('path_win32_relative', (from, to) => path.win32.relative(from, to));
        this.registerFilter('util_format', (format, ...args) => {
            return util.format(format, ...args);
        });
        this.registerFilter('to_filename', (input) => {
            const fixed = this.platformDetector.isWindows()
                ? input.replace(/[^a-zA-Z0-9\\:]+/g, '-')
                : input.replace(/[^a-zA-Z0-9/]+/g, '-');
            return fixed.replace(/--/g, '-');
        });
        this.registerFilter('join_lines', (input) => {
            if (Array.isArray(input)) {
                return input.join(os.EOL);
            }
            return String(input);
        });
        this.registerFilter('split_lines', (input) => {
            if (Array.isArray(input)) {
                return splitLines(input.join(os.EOL));
            }
            return splitLines(input);
        });
        this.registerFilter('keys', (input) => {
            const names = getDropNames(input);
            if (names !== undefined) {
                return names;
            }
            if (isJsonObject(input)) {
                const keys = Object.keys(input);
                return keys;
            }
            else if (Array.isArray(input)) {
                const keys = Object.keys(input);
                return keys;
            }
            else {
                return String(input);
            }
        });
        this._registerJsonFilters();
    }
    _registerJsonFilters() {
        for (const name of ['json', 'jsonify', 'inspect']) {
            const filter = this.filters[name];
            this.registerFilter(name, function (input, ...args) {
                if (getDropNames(input) !== undefined) {
                    throw new Error('the whole properties or matrix object cannot be converted, ' +
                        'use a name');
                }
                return filter.call(this, input, ...args);
            });
        }
    }
    _registerRawTag() {
        const RawTag = this.tags.raw;
        this.registerTag('raw', class extends RawTag {
            render(context) {
                const text = super.render(context);
                const environments = context.environments;
                return environments[PROTECT_RAW_KEY] === true
                    ? protectBraces(text)
                    : text;
            }
        });
    }
}
//# sourceMappingURL=liquid-engine.js.map