import { IMessageDataWrapper, IMessageParser } from '@volt/api';
import { RoomChatSettings } from '../../roomsettings';

export class RoomChatSettingsParser implements IMessageParser
{
    private _chat: RoomChatSettings;

    public flush(): boolean
    {
        this._chat = null;

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._chat = RoomChatSettings.fromFloodSensitivity(wrapper.readInt());

        return true;
    }

    public get chat(): RoomChatSettings
    {
        return this._chat;
    }
}
