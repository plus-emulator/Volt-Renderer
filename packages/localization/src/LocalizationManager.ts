import { ILocalizationManager } from '@volt/api';
import { BadgePointLimitsEvent, GetCommunication } from '@volt/communication';
import { GetConfiguration } from '@volt/configuration';
import { loadGamedata } from '@volt/utils';
import { BadgeBaseAndLevel } from './BadgeBaseAndLevel';

export class LocalizationManager implements ILocalizationManager
{
    /** AIR CoreLocalizationManager.parseLocalization (CoreLocalizationManager.as:383,400): every literal "\\n" in a value becomes a line break. */
    private static readonly LITERAL_NEWLINE = /\\n/gm;

    private static decodeValue(value: unknown): unknown
    {
        return (typeof value === 'string' && value.includes('\\n')) ? value.replace(LocalizationManager.LITERAL_NEWLINE, '\n') : value;
    }

    /**
     * AIR Localization.fillParameterValues: every "%name%" of a text is replaced, in any letter case (RegExp "gim"), so a
     * parameter used twice (the author name of groupforum.view.forum_details is both a link target and the link text) is
     * filled everywhere. The value is inserted as it is.
     */
    public static replaceParameter(value: string, parameter: string, replacement: string): string
    {
        if(!value || !parameter) return value;

        const pattern = new RegExp('%' + parameter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '%', 'gi');

        return value.replace(pattern, () => replacement);
    }

    private _definitions: Map<string, string> = new Map();
    private _baseCache: Map<string, string> = new Map();
    private _baseDocuments: Record<string, unknown>[] = [];
    private _overrideDefinitions: Map<string, string> = new Map();
    private _furnitureResolver: ((key: string) => string | null) | null = null;
    private _textFilter: ((text: string) => string) | null = null;
    private _parameters: Map<string, Map<string, string>> = new Map();
    private _badgePointLimits: Map<string, number> = new Map();
    private _romanNumerals: string[] = [ 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX' ];

    public async init(): Promise<void>
    {
        try
        {
            const urls = GetConfiguration().getValue<string[]>('external.texts.url').slice();

            if(!urls || !urls.length) throw new Error('Missing "external.texts.url" in config — add the localization URL to your ui-config.json');

            const firstEmptyUrl = urls.findIndex(url => !url || !url.length);
            const textUrls = ((firstEmptyUrl >= 0) ? urls.slice(0, firstEmptyUrl) : urls).map(url => GetConfiguration().interpolate(url));

            // Downloaded together, applied in order so later files still override earlier ones.
            const documents = await Promise.all(textUrls.map(async url =>
            {
                try
                {
                    return await loadGamedata(url);
                }
                catch (err)
                {
                    throw new Error(`Could not load localization file "${ url }" — check "external.texts.url" in ui-config.json (${ err?.message || err })`);
                }
            }));

            for(const data of documents) this.parseLocalization(data);

            GetCommunication().registerMessageEvent(new BadgePointLimitsEvent(this.onBadgePointLimitsEvent.bind(this)));
        }

        catch (err)
        {
            throw new Error(err.message || String(err));
        }
    }

    private parseLocalization(data: { [index: string]: any }): boolean
    {
        if(!data) return false;

        // Retain parsed documents directly and decode keys lazily on lookup so boot skips 30k+ Map insertions.
        this._baseDocuments.push(data);

        return true;
    }

    private lookupBaseDefinition(key: string): string | undefined
    {
        if(this._baseCache.has(key)) return this._baseCache.get(key);

        for(let i = this._baseDocuments.length - 1; i >= 0; i--)
        {
            const doc = this._baseDocuments[i];

            if(Object.prototype.hasOwnProperty.call(doc, key))
            {
                const decoded = LocalizationManager.decodeValue(doc[key]) as string;

                this._baseCache.set(key, decoded);

                return decoded;
            }
        }

        return undefined;
    }

    private onBadgePointLimitsEvent(event: BadgePointLimitsEvent): void
    {
        const parser = event.getParser();

        for(const data of parser.data) this.setBadgePointLimit(data.badgeId, data.limit);
    }

    public getBadgePointLimit(badge: string): number
    {
        return (this._badgePointLimits.get(badge) || -1);
    }

    public setBadgePointLimit(badge: string, point: number): void
    {
        this._badgePointLimits.set(badge, point);
    }

    public getRomanNumeral(number: number): string
    {
        return this._romanNumerals[Math.max(0, (number - 1))];
    }

    public getPreviousLevelBadgeId(badgeName: string): string
    {
        const badge = new BadgeBaseAndLevel(badgeName);

        badge.level--;

        return badge.getBadgeId;
    }

    public setFurnitureResolver(resolver: ((key: string) => string | null) | null): void
    {
        this._furnitureResolver = resolver;
    }

    public setTextFilter(filter: ((text: string) => string) | null): void
    {
        this._textFilter = filter;
    }

    public get textFilter(): ((text: string) => string) | null
    {
        return this._textFilter;
    }

    private resolveFurnitureValue(key: string): string | null
    {
        if(!this._furnitureResolver) return null;

        if(!key.startsWith('roomItem.') && !key.startsWith('wallItem.')) return null;

        const value = this._furnitureResolver(key);

        if(value === null || value === undefined) return null;

        return LocalizationManager.decodeValue(value) as string;
    }

    public hasValue(key: string): boolean
    {
        return (this._overrideDefinitions.has(key) || this._definitions.has(key) || (this.resolveFurnitureValue(key) !== null) || (this.lookupBaseDefinition(key) !== undefined));
    }

    public getValue(key: string, doParams: boolean = true): string
    {
        return this.readValue(key, doParams, this._textFilter);
    }

    private expandKey(key: string, doParams: boolean, filter: ((text: string) => string) | null): string
    {
        if(!key.includes('${')) return key;

        return key.replace(/\$\{.[^}]*\}/g, match => this.readValue(match.slice(2, -1), doParams, filter));
    }

    private readValue(sourceKey: string, doParams: boolean, filter: ((text: string) => string) | null): string
    {
        if(!sourceKey || !sourceKey.length) return null;

        // A filtered text never becomes part of a key.
        const key = this.expandKey(sourceKey, doParams, null);

        let value = (this._overrideDefinitions.get(key) || this._definitions.get(key) || this.resolveFurnitureValue(key) || this.lookupBaseDefinition(key) || null);

        if(!value)
        {
            value = (GetConfiguration().definitions.get(key) as any);

            if(value) return value;
        }

        if(!value) return (filter && (key !== sourceKey)) ? this.expandKey(sourceKey, doParams, filter) : key;

        if(filter && (typeof value === 'string')) value = filter(value);

        if(doParams)
        {
            const parameters = this._parameters.get(key);

            if(parameters)
            {
                for(const [parameter, replacement] of parameters)
                {
                    value = LocalizationManager.replaceParameter(value, parameter, replacement);
                }
            }
        }

        return (value || key);
    }

    public getValueWithParameter(key: string, parameter: string, replacement: string): string
    {
        const value = this.getValue(key, false);

        const replacedValue = LocalizationManager.replaceParameter(value, parameter, replacement);

        if(value.startsWith('%{'))
        {
            // This adds support for multi-optioned texts like
            // catalog.vip.item.header.months=%{NUM_MONTHS|0 months|1 month|%% months}
            // It only checks for this multi-optioned thext if the value of the key starts with %{

            // If it does, it will create a RegEx with the provided parameter, eg. NUM_DAYS or NUM_MONTS
            // Then, based on the provided replacement it searches for the resultgroup based on the replacement.
            // If the replacement is not either 0, 1 - it will be assumed it will be plural. (eg. Months)
            const regex = new RegExp('%{' + parameter.toUpperCase() + '\\|([^|]*)\\|([^|]*)\\|([^|]*)}');
            const result = value.match(regex);

            if(!result) return replacedValue;

            let indexKey = -1;
            const replacementAsNumber = Number.parseInt(replacement);
            let replace = false;

            switch(replacementAsNumber)
            {
                case 0:
                    indexKey = 1;
                    break;
                case 1:
                    indexKey = 2;
                    break;
                default:
                case 2:
                    indexKey = 3;
                    replace = true;
                    break;
            }


            if(indexKey == -1 || typeof result[indexKey] == 'undefined')
            {
                return replacedValue;
            }

            const valueFromResults = result[indexKey];

            if(valueFromResults)
            {
                return valueFromResults.replace('%%', replacement);
            }
        }

        return replacedValue;
    }

    public getValueWithParameters(key: string, parameters: string[], replacements: string[]): string
    {
        return this.fillParameters(this.getValue(key, false), parameters, replacements);
    }

    public getRawValueWithParameters(key: string, parameters: string[], replacements: string[]): string
    {
        return this.fillParameters(this.readValue(key, false, null), parameters, replacements);
    }

    private fillParameters(value: string, parameters: string[], replacements: string[]): string
    {
        if(parameters)
        {
            for(let i = 0; i < parameters.length; i++)
            {
                const parameter = parameters[i];
                const replacement = replacements[i];

                if(replacement === undefined) continue;

                value = LocalizationManager.replaceParameter(value, parameter, replacement);

                if(value.startsWith('%{'))
                {
                    const regex = new RegExp('%{' + parameter.toUpperCase() + '\\|([^|]*)\\|([^|]*)\\|([^|]*)}');
                    const result = value.match(regex);

                    if(!result) continue;

                    const replacementAsNumber = parseInt(replacement);

                    let indexKey = -1;
                    let replace = false;

                    switch(replacementAsNumber)
                    {
                        case 0:
                            indexKey = 1;
                            break;
                        case 1:
                            indexKey = 2;
                            break;
                        case 2:
                        default:
                            indexKey = 3;
                            replace = true;
                            break;
                    }


                    if((indexKey === -1) || (typeof result[indexKey] === 'undefined')) continue;

                    const valueFromResults = result[indexKey];

                    if(valueFromResults)
                    {
                        value = valueFromResults.replace('%%', replacement);
                    }
                }
            }
        }

        return value;
    }

    public setValue(key: string, value: string): void
    {
        this._definitions.set(key, LocalizationManager.decodeValue(value) as string);
    }

    public setOverrideValues(values: Map<string, string>): void
    {
        this._overrideDefinitions = (values || new Map());
    }

    public clearOverrideValues(): void
    {
        this._overrideDefinitions.clear();
    }

    public registerParameter(key: string, parameter: string, value: string): void
    {
        if(!key || (key.length === 0) || !parameter || (parameter.length === 0)) return;

        let existing = this._parameters.get(key);

        if(!existing)
        {
            existing = new Map();

            this._parameters.set(key, existing);
        }

        existing.set(parameter, value);
    }

    public getBadgeName(key: string): string
    {
        const badge = new BadgeBaseAndLevel(key);
        const keys = ['badge_name_' + key, 'badge_name_' + badge.base];

        let name = this.fixBadLocalization(this.getExistingKey(keys));

        name = name.replace('%roman%', this.getRomanNumeral(badge.level));

        return name;
    }

    public getBadgeDesc(key: string): string
    {
        const badge = new BadgeBaseAndLevel(key);
        const keys = ['badge_desc_' + key, 'badge_desc_' + badge.base];

        let desc = this.fixBadLocalization(this.getExistingKey(keys));

        // The official getBadgeDesc registers "limit" from an int lookup of the badge point limits (BadgePointLimits, 1231),
        // so a badge without a limit shows 0 rather than the raw placeholder.
        desc = desc.replace('%limit%', (this._badgePointLimits.get(key) ?? 0).toString());
        desc = desc.replace('%roman%', this.getRomanNumeral(badge.level));

        return desc;
    }

    private getExistingKey(keys: string[]): string
    {
        for(const entry of keys)
        {
            if(this.readValue(entry, true, null) != entry) return this.getValue(entry);
        }

        return '';
    }

    private fixBadLocalization(value: string): string
    {
        return value.replace('${', '$')
            .replace('{', '$')
            .replace('}', '$');
    }
}
