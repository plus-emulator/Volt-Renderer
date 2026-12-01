import { GetConfiguration } from '@volt/configuration';

let badgeEffects: number[] = null;

/** A badge effect, such as the staff or ambassador sign, only draws above the head. */
export const IsAvatarBadgeEffect = (effectId: number): boolean =>
{
    if(!badgeEffects) badgeEffects = GetConfiguration().getValue<number[]>('avatar.effect.badge_ids', [102, 178]) ?? [];

    return badgeEffects.includes(effectId);
};
