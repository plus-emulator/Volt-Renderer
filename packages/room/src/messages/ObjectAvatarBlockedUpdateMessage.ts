import { ObjectStateUpdateMessage } from './ObjectStateUpdateMessage';

export class ObjectAvatarBlockedUpdateMessage extends ObjectStateUpdateMessage
{
    constructor(public readonly isBlocked: boolean)
    {
        super();
    }
}
