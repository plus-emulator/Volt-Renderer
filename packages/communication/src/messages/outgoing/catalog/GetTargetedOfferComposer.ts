import { IMessageComposer } from '@volt/api';

export class GetTargetedOfferComposer implements IMessageComposer<ConstructorParameters<typeof GetTargetedOfferComposer>>
{
    private _data: ConstructorParameters<typeof GetTargetedOfferComposer>;

    constructor(offerId: number)
    {
        this._data = [offerId];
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
