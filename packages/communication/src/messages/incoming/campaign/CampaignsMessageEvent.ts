import { IMessageEvent } from '@volt/api';
import { MessageEvent } from '@volt/events';
import { CampaignsMessageParser } from '../../parser';

export class CampaignsMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, CampaignsMessageParser);
    }

    public getParser(): CampaignsMessageParser
    {
        return this.parser as CampaignsMessageParser;
    }
}
