import { IMessageDataWrapper } from '@volt/api';

/** One live campaign. Promo strings are empty when the campaign has no promo. */
export class CampaignData
{
    private _code: string;
    private _secondsLeft: number;
    private _promoTitle: string;
    private _promoImage: string;
    private _promoLink: string;
    private _trackIds: string[];
    private _questCategories: string[];
    private _calendarName: string;
    private _currencyTypes: number[];
    private _currencyPage: string;

    constructor(wrapper: IMessageDataWrapper)
    {
        this._code = wrapper.readString();
        this._secondsLeft = wrapper.readInt();
        this._promoTitle = wrapper.readString();
        this._promoImage = wrapper.readString();
        this._promoLink = wrapper.readString();
        this._trackIds = [];
        this._questCategories = [];

        const trackCount = wrapper.readInt();

        for(let i = 0; i < trackCount; i++) this._trackIds.push(wrapper.readString());

        const categoryCount = wrapper.readInt();

        for(let i = 0; i < categoryCount; i++) this._questCategories.push(wrapper.readString());

        this._calendarName = wrapper.readString();
        this._currencyTypes = [];

        const currencyCount = wrapper.readInt();

        for(let i = 0; i < currencyCount; i++) this._currencyTypes.push(wrapper.readInt());

        this._currencyPage = wrapper.readString();
    }

    public get code(): string
    {
        return this._code;
    }

    public get secondsLeft(): number
    {
        return this._secondsLeft;
    }

    public get promoTitle(): string
    {
        return this._promoTitle;
    }

    public get promoImage(): string
    {
        return this._promoImage;
    }

    public get promoLink(): string
    {
        return this._promoLink;
    }

    public get trackIds(): string[]
    {
        return this._trackIds;
    }

    public get questCategories(): string[]
    {
        return this._questCategories;
    }

    public get calendarName(): string
    {
        return this._calendarName;
    }

    public get currencyTypes(): number[]
    {
        return this._currencyTypes;
    }

    public get currencyPage(): string
    {
        return this._currencyPage;
    }
}
