import { IMessageDataWrapper, IMessageParser } from '@volt/api';

// AIR WIN63-202612171457-167960893 package_18/class_1939.as (content: package_20/class_3162.as).
export class NewConsoleMessageParser implements IMessageParser
{
    public static readonly CONTENT_TEXT: number = 0;
    public static readonly CONTENT_HABBICON: number = 1;

    private _chatId: number;
    private _messageType: number;
    private _messageText: string;
    private _habbiconId: number;
    private _secondsSinceSent: number;
    private _messageId: string;
    private _confirmationId: number;
    private _senderId: number;
    private _senderName: string;
    private _senderFigure: string;

    public flush(): boolean
    {
        this._chatId = 0;
        this._messageType = NewConsoleMessageParser.CONTENT_TEXT;
        this._messageText = null;
        this._habbiconId = 0;
        this._secondsSinceSent = 0;
        this._messageId = null;
        this._confirmationId = 0;
        this._senderId = 0;
        this._senderName = null;
        this._senderFigure = null;

        return true;
    }

    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._chatId = wrapper.readInt();

        const content = NewConsoleMessageParser.readContent(wrapper);

        this._messageType = content.messageType;
        this._messageText = content.messageText;
        this._habbiconId = content.habbiconId;
        this._secondsSinceSent = wrapper.readInt();
        this._messageId = wrapper.readString();
        this._confirmationId = wrapper.readInt();
        this._senderId = wrapper.readInt();
        this._senderName = wrapper.readString();
        this._senderFigure = wrapper.readString();

        return true;
    }

    // AIR package_20/class_3162: type 0 carries text, type 1 a Habbicon id, any other type nothing.
    public static readContent(wrapper: IMessageDataWrapper): { messageType: number; messageText: string; habbiconId: number }
    {
        switch(wrapper.readInt())
        {
            case NewConsoleMessageParser.CONTENT_TEXT:
                return { messageType: NewConsoleMessageParser.CONTENT_TEXT, messageText: wrapper.readString(), habbiconId: 0 };
            case NewConsoleMessageParser.CONTENT_HABBICON:
                return { messageType: NewConsoleMessageParser.CONTENT_HABBICON, messageText: '', habbiconId: wrapper.readInt() };
            default:
                return { messageType: NewConsoleMessageParser.CONTENT_TEXT, messageText: '', habbiconId: 0 };
        }
    }

    public get chatId(): number
    {
        return this._chatId;
    }

    public get messageType(): number
    {
        return this._messageType;
    }

    public get messageText(): string
    {
        return this._messageText;
    }

    public get habbiconId(): number
    {
        return this._habbiconId;
    }

    public get secondsSinceSent(): number
    {
        return this._secondsSinceSent;
    }

    public get messageId(): string
    {
        return this._messageId;
    }

    public get confirmationId(): number
    {
        return this._confirmationId;
    }

    public get senderId(): number
    {
        return this._senderId;
    }

    public get senderName(): string
    {
        return this._senderName;
    }

    public get senderFigure(): string
    {
        return this._senderFigure;
    }
}
