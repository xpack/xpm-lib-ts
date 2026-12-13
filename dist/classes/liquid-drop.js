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
        if (this._properties[key] === undefined) {
            throw new TemplateError(`"properties.${key}" not defined`);
        }
        const log = this._log;
        const value = this._properties[key];
        log.trace(`${LiquidPropertiesDrop.name}.liquidMethodMissing('${key}') in (`, value, ')');
        let result;
        if (!isString(value) && !Array.isArray(value)) {
            return value;
        }
        const valueString = Array.isArray(value) ? value.join('') : value;
        if (valueString.includes('{{') || valueString.includes('{%')) {
            result = await renderNested({
                engine: this._engine,
                context,
                name: `properties.${key}`,
                template: valueString,
            });
        }
        else {
            result = value;
        }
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
        if (this._matrix[key] === undefined) {
            throw new TemplateError(`"matrix.${key}" not defined`);
        }
        const log = this._log;
        const value = this._matrix[key];
        log.trace(`${LiquidMatrixDrop.name}.liquidMethodMissing('${key}') in (`, value, ')');
        let result;
        if (isJsonObject(value)) {
            return value;
        }
        const valueString = Array.isArray(value) ? value.join('') : value;
        if (valueString.includes('{{') || valueString.includes('{%')) {
            result = await renderNested({
                engine: this._engine,
                context,
                name: `matrix.${key}`,
                template: valueString,
            });
        }
        else {
            result = value;
        }
        log.trace(`${LiquidMatrixDrop.name}.liquidMethodMissing('${key}')` + ` => (`, result, ')');
        return result;
    }
}
//# sourceMappingURL=liquid-drop.js.map