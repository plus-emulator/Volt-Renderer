export interface ILocalizationManager
{
    init(): Promise<void>;
    getRomanNumeral(number: number): string;
    getPreviousLevelBadgeId(badgeName: string): string;
    hasValue(key: string): boolean;
    getValue(key: string, doParams?: boolean): string;
    getValueWithParameter(key: string, parameter: string, replacement: string): string;
    getValueWithParameters(key: string, parameters: string[], replacements: string[]): string;
    /** The hotel's own text, without the text filter. For a text that the client compares, parses, opens or sends. */
    getRawValueWithParameters?(key: string, parameters: string[], replacements: string[]): string;
    setValue(key: string, value: string): void;
    setOverrideValues(values: Map<string, string>): void;
    clearOverrideValues(): void;
    setFurnitureResolver?(resolver: ((key: string) => string | null) | null): void;
    /** The filter gets each hotel text before its parameters are filled in, and gives the text to show. */
    setTextFilter?(filter: ((text: string) => string) | null): void;
    readonly textFilter?: ((text: string) => string) | null;
    registerParameter(key: string, parameter: string, value: string): void;
    getBadgeName(key: string): string;
    getBadgeDesc(key: string): string;
    getBadgePointLimit(badge: string): number;
    setBadgePointLimit(badge: string, point: number): void;
}
