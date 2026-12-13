/**
 * The name of the context variable which asks the <code>raw</code> tag to
 * protect its content.
 */
export declare const PROTECT_RAW_KEY = "__xpmProtectRaw";
/**
 * Hides the braces of a string from the Liquid engine.
 *
 * @param text - The text to protect.
 * @returns The text without opening braces.
 */
export declare function protectBraces(text: string): string;
/**
 * Restores the braces hidden by {@link protectBraces}.
 *
 * @param text - The protected text.
 * @returns The original text.
 */
export declare function restoreBraces(text: string): string;
/**
 * Hides the braces of all the strings in a value.
 *
 * @param value - A string, an array, or an object; other values are returned
 * unchanged.
 * @returns A protected copy of the value.
 */
export declare function protectValue(value: unknown): unknown;
/**
 * Protects the values of the environment variables.
 *
 * @remarks
 * The environment is wrapped, not copied, because <code>process.env</code>
 * ignores the case of the names on Windows, which a copy would lose. The
 * values are protected when they are read.
 *
 * @param env - The environment, possibly undefined.
 * @returns A view of the environment with protected values, or the input
 * when it is not an object.
 */
export declare function protectEnvironment(env: unknown): unknown;
/**
 * Protects the <code>package.json</code> content, except the
 * <code>xpack</code> section.
 *
 * @remarks
 * The <code>xpack</code> section is where templates are written, so its
 * strings must continue to be substituted; the other fields are data.
 *
 * @param jsonPackage - The parsed <code>package.json</code>, possibly
 * undefined.
 * @returns A copy with protected values, or the input when it is not an
 * object.
 */
export declare function protectPackage(jsonPackage: unknown): unknown;
//# sourceMappingURL=protect-substitutions.d.ts.map