import { IMessageDataWrapper, IMessageParser } from '@volt/api';
import { ByteBlock } from '../../../codec/ByteBlock';

/** A named message from a server plugin, or from the plugin layer of the emulator for names that start with `volt.`. */
export class PluginMessageParser implements IMessageParser
{
    private _name: string = '';
    private _requestId: number = 0;
    private _body: Uint8Array = new Uint8Array(0);

    public flush(): boolean
    {
        this._name = '';
        this._requestId = 0;
        this._body = new Uint8Array(0);

        return true;
    }

    /** A packet that ends too early, has a wrong body length or a request number below 0 is dropped. */
    public parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper || (wrapper.remainingBytes ?? 0) < 2) return false;

        const nameLength = wrapper.readShort();

        if(nameLength < 0 || (wrapper.remainingBytes ?? 0) < nameLength + 4) return false;

        this._name = wrapper.readBytes(nameLength).toString('utf8');
        this._requestId = wrapper.readInt();

        if(this._requestId < 0) return false;

        const body = ByteBlock.read(wrapper);

        if(!body) return false;

        this._body = body;

        return true;
    }

    public get name(): string
    {
        return this._name;
    }

    /** 0 for a message that is no answer. */
    public get requestId(): number
    {
        return this._requestId;
    }

    /** JSON in UTF-8. */
    public get body(): Uint8Array
    {
        return this._body;
    }
}
