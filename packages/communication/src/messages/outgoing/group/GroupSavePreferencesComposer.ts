import { IMessageComposer } from '@volt/api';

export class GroupSavePreferencesComposer implements IMessageComposer<ConstructorParameters<typeof GroupSavePreferencesComposer>>
{
    private _data: ConstructorParameters<typeof GroupSavePreferencesComposer>;

    constructor(groupId: number, guildType: number, rightsLevel: number, allowPrivateInvitations: boolean)
    {
        this._data = [ groupId, guildType, rightsLevel, allowPrivateInvitations ];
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
