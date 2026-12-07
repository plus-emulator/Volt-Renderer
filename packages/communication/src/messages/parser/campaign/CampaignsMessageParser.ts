import { IMessageDataWrapper, IMessageParser } from '@volt/api';
import { CampaignData } from './CampaignData';

/** Campaigns (10202): every live campaign. Upcoming campaigns are never sent. */
export class CampaignsMessageParser implements IMessageParser
{
    private _campaigns: CampaignData[];

    public flush(): boolean
    {
        this._campaigns = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        const count = wrapper.readInt();

        for(let i = 0; i < count; i++) this._campaigns.push(new CampaignData(wrapper));

        return true;
    }

    public get campaigns(): CampaignData[]
    {
        return this._campaigns;
    }
}
