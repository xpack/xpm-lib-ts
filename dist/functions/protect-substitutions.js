import { isJsonObject, isString } from './is-something.js';
const PROTECTED_BRACE = '';
export const PROTECT_RAW_KEY = '__xpmProtectRaw';
export function protectBraces(text) {
    return text.replaceAll('{', PROTECTED_BRACE);
}
export function restoreBraces(text) {
    return text.replaceAll(PROTECTED_BRACE, '{');
}
export function protectValue(value) {
    if (isString(value)) {
        return protectBraces(value);
    }
    if (Array.isArray(value)) {
        return value.map((element) => protectValue(element));
    }
    if (isJsonObject(value)) {
        return Object.fromEntries(Object.entries(value).map(([key, element]) => [
            key,
            protectValue(element),
        ]));
    }
    return value;
}
export function protectEnvironment(env) {
    if (!isJsonObject(env)) {
        return env;
    }
    return new Proxy(env, {
        get(target, key) {
            const value = Reflect.get(target, key);
            return isString(value) ? protectBraces(value) : value;
        },
    });
}
export function protectPackage(jsonPackage) {
    if (!isJsonObject(jsonPackage)) {
        return jsonPackage;
    }
    return Object.fromEntries(Object.entries(jsonPackage).map(([key, value]) => [
        key,
        key === 'xpack' ? value : protectValue(value),
    ]));
}
//# sourceMappingURL=protect-substitutions.js.map