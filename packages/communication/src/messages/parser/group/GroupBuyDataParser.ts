import { IMessageDataWrapper, IMessageParser } from '@volt/api';
import { GroupDataBadgePart } from './utils';

export interface GroupBaseRoom
{
    roomId: number;
    roomName: string;
    hasControllers: boolean;
}

// AIR WIN63-202610151745-318700621 package_37/class_3515.as:24 (data: package_9/class_2068.as).
export class GroupBuyDataParser implements IMessageParser
{
    private _groupCost: number;
    private _availableRooms: GroupBaseRoom[];
    private _badgeParts: GroupDataBadgePart[];

    flush(): boolean
    {
        this._groupCost = 0;
        this._availableRooms = [];
        this._badgeParts = [];

        return true;
    }

    parse(wrapper: IMessageDataWrapper): boolean
    {
        if(!wrapper) return false;

        this._groupCost = wrapper.readInt();
        let availableRoomsCount = wrapper.readInt();

        while(availableRoomsCount > 0)
        {
            this._availableRooms.push({ roomId: wrapper.readInt(), roomName: wrapper.readString(), hasControllers: wrapper.readBoolean() });

            availableRoomsCount--;
        }

        let badgePartsCount = wrapper.readInt();

        while(badgePartsCount > 0)
        {
            const part = new GroupDataBadgePart(this._badgeParts.length === 0);

            part.key = wrapper.readInt();
            part.color = wrapper.readInt();
            part.position = wrapper.readInt();

            this._badgeParts.push(part);

            badgePartsCount--;
        }

        return true;
    }

    public get groupCost(): number
    {
        return this._groupCost;
    }

    public get availableRooms(): GroupBaseRoom[]
    {
        return this._availableRooms;
    }

    public get badgeParts(): GroupDataBadgePart[]
    {
        return this._badgeParts;
    }
}
