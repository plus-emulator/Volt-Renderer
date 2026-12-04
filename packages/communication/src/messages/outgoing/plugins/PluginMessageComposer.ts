import { IMessageComposer } from '@volt/api';
import { ByteBlock } from '../../../codec/ByteBlock';

/** A named message to a server plugin. The body is JSON in UTF-8. */
export class PluginMessageComposer implements IMessageComposer<[string, number, ByteBlock]>
{
    private _data: [string, number, ByteBlock];

    constructor(name: string, requestId: number, body: Uint8Array)
    {
        this._data = [ name, requestId, new ByteBlock(body) ];
    }

    public getMessageArray()
    {
        return this._data;
    }

    public dispose(): void
    {
        return;
    }
}
