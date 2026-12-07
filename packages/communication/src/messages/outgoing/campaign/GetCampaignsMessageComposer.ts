import { IMessageComposer } from '@volt/api';

export class GetCampaignsMessageComposer implements IMessageComposer<ConstructorParameters<typeof GetCampaignsMessageComposer>>
{
    private _data: ConstructorParameters<typeof GetCampaignsMessageComposer>;

    constructor()
    {
        this._data = [];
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
