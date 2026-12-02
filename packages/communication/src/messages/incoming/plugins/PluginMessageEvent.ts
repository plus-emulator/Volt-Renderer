import { IMessageEvent } from '@volt/api';
import { MessageEvent } from '@volt/events';
import { PluginMessageParser } from '../../parser';

export class PluginMessageEvent extends MessageEvent implements IMessageEvent
{
    constructor(callBack: Function)
    {
        super(callBack, PluginMessageParser);
    }

    public getParser(): PluginMessageParser
    {
        return this.parser as PluginMessageParser;
    }
}
