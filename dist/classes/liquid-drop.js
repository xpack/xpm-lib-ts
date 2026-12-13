import * as liquidjs from 'liquidjs';
import { isJsonObject, isString } from '../functions/is-something.js';
import { TemplateError } from './errors.js';
const namesBeingRendered = new WeakMap();
async function renderNested({ engine, context, name, template, }) {
    let names = namesBeingRendered.get(context);
    if (names === undefined) {
        names = new Set();
        namesBeingRendered.set(context, names);
    }
    if (names.has(name)) {
        const chain = [...names, name];
        throw new TemplateError(`circular reference: ${chain.slice(chain.indexOf(name)).join(' -> ')}`);
    }
    names.add(name);
    try {
        return (await engine.parseAndRender(template, context));
    }
    finally {
        names.delete(name);
    }
}
async function renderValue({ engine, context, name, value, }) {
    const render = async (template) => await renderNested({ engine, context, name, template });
    const hasTemplate = (element) => isString(element) &&
        (element.includes('{{') || element.includes('{%'));
    if (!Array.isArray(value)) {
        return hasTemplate(value) ? await render(value) : value;
    }
    const elements = value;
    if (!elements.some((element) => hasTemplate(element))) {
        return elements;
    }
    if (elements.join('').includes('{%')) {
        return await render(elements.join(''));
    }
    const results = [];
    for (const element of elements) {
        results.push(hasTemplate(element) ? await render(element) : element);
    }
    return results;
}
const namesByView = new WeakMap();
export function getDropNames(input) {
    return typeof input === 'object' && input !== null
        ? namesByView.get(input)
        : undefined;
}
export function hideDropMembers(drop, names) {
    const view = new Proxy(drop, {
        get(target, key) {
            if (key === 'liquidMethodMissing') {
                const method = Reflect.get(target, key);
                return method.bind(target);
            }
            return typeof key === 'string' ? undefined : Reflect.get(target, key);
        },
    });
    namesByView.set(view, names);
    return view;
}
export class LiquidPropertiesDrop extends liquidjs.Drop {
    _log;
    _properties;
    _engine;
    constructor({ engine, properties, log, }) {
        super();
        log.trace(`${LiquidPropertiesDrop.name}()`);
        this._log = log;
        this._engine = engine;
        this._properties = properties;
    }
    async liquidMethodMissing(key, context) {
        if (!Object.hasOwn(this._properties, key) ||
            this._properties[key] === undefined) {
            throw new TemplateError(`"properties.${key}" not defined`);
        }
        const log = this._log;
        const value = this._properties[key];
        log.trace(`${LiquidPropertiesDrop.name}.liquidMethodMissing('${key}') in (`, value, ')');
        const result = await renderValue({
            engine: this._engine,
            context,
            name: `properties.${key}`,
            value,
        });
        log.trace(`${LiquidPropertiesDrop.name}.liquidMethodMissing('${key}')` + ` => (`, result, ')');
        return result;
    }
}
export class LiquidMatrixDrop extends liquidjs.Drop {
    _log;
    _matrix;
    _engine;
    constructor({ engine, matrix, log }) {
        super();
        log.trace(`${LiquidMatrixDrop.name}()`);
        this._log = log;
        this._engine = engine;
        this._matrix = matrix;
    }
    async liquidMethodMissing(key, context) {
        if (!Object.hasOwn(this._matrix, key) || this._matrix[key] === undefined) {
            throw new TemplateError(`"matrix.${key}" not defined`);
        }
        const log = this._log;
        const value = this._matrix[key];
        log.trace(`${LiquidMatrixDrop.name}.liquidMethodMissing('${key}') in (`, value, ')');
        if (value === null) {
            throw new TemplateError(`"matrix.${key}" is null`);
        }
        if (isJsonObject(value)) {
            return value;
        }
        const result = await renderValue({
            engine: this._engine,
            context,
            name: `matrix.${key}`,
            value,
        });
        log.trace(`${LiquidMatrixDrop.name}.liquidMethodMissing('${key}')` + ` => (`, result, ')');
        return result;
    }
}
//# sourceMappingURL=liquid-drop.js.map