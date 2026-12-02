import { IMessageDataWrapper } from '@volt/api';

/** A block of bytes in a packet: an int with the length, then the bytes. */
export class ByteBlock
{
    private _bytes: Uint8Array;

    constructor(bytes: Uint8Array)
    {
        this._bytes = bytes;
    }

    public get bytes(): Uint8Array
    {
        return this._bytes;
    }

    /** Null when the length is below 0 or longer than the rest of the packet. */
    public static read(wrapper: IMessageDataWrapper): Uint8Array | null
    {
        if((wrapper.remainingBytes ?? 0) < 4) return null;

        const length = wrapper.readInt();

        if(length < 0 || length > (wrapper.remainingBytes ?? 0)) return null;

        return new Uint8Array(wrapper.readBytes(length).toArrayBuffer());
    }
}
