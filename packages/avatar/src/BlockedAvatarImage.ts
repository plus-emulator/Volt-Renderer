import { AvatarAction } from '@volt/api';
import { AvatarImage } from './AvatarImage';

export class BlockedAvatarImage extends AvatarImage
{
    private static POSTURES: string[] = [
        AvatarAction.POSTURE_LAY,
        AvatarAction.POSTURE_WALK,
        AvatarAction.POSTURE_STAND,
        AvatarAction.POSTURE_SWIM,
        AvatarAction.POSTURE_FLOAT,
        AvatarAction.POSTURE_SIT
    ];

    private static ACTIONS: string[] = [
        AvatarAction.EFFECT,
        AvatarAction.DANCE,
        AvatarAction.SIGN,
        AvatarAction.USE_OBJECT,
        AvatarAction.EXPRESSION_WAVE,
        AvatarAction.EXPRESSION_CRY,
        AvatarAction.EXPRESSION_BLOW_A_KISS,
        AvatarAction.EXPRESSION_67
    ];

    public appendAction(actionType: string, ...actionParameters: any[]): boolean
    {
        const shown = (actionType === AvatarAction.POSTURE) ? BlockedAvatarImage.POSTURES.includes(actionParameters[0]) : BlockedAvatarImage.ACTIONS.includes(actionType);

        if(!shown) return true;

        return super.appendAction(actionType, ...actionParameters);
    }

    public isBlocked(): boolean
    {
        return true;
    }
}
