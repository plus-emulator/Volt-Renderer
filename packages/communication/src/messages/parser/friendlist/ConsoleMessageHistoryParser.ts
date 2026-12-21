import { IMessageDataWrapper, IMessageParser } from '@volt/api';
import { NewConsoleMessageParser } from './NewConsoleMessageParser';

export interface ConsoleHistoryMessage
{
    senderId: number;
    senderName: string;
    senderFigure: string;
    messageType: number;
    messageText: string;
    habbiconId: number;
    secondsSinceSent: number;
    messageId: string;
}

// One page of older console messages, oldest first.
export class ConsoleMessageHistoryParser implements IMessageParser
{
    private _chatId: number;
    private _messages: ConsoleHistoryMessage[];

    public flush(): boolean
    {
        this._chatId = 0;
        this._messages = [];

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._chatId = wrapper.readInt();

        let count = wrapper.readInt();

        while(count > 0)
        {
            const senderId = wrapper.readInt();
            const senderName = wrapper.readString();
            const senderFigure = wrapper.readString();
            const content = NewConsoleMessageParser.readContent(wrapper);

            this._messages.push({ senderId, senderName, senderFigure, ...content, secondsSinceSent: wrapper.readInt(), messageId: wrapper.readString() });

            count--;
        }

        return true;
    }

    public get chatId(): number
    {
        return this._chatId;
    }

    public get messages(): ConsoleHistoryMessage[]
    {
        return this._messages;
    }
}
