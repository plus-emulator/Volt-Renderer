import { CinematicTween } from './CinematicTween';

export const CinematicDarknessShape = {
    CIRCLE: 0,
    ISOMETRIC: 1,
    ISOMETRIC_SELECTED_OBJECT: 2,
    ISOMETRIC_ALL_OBJECTS: 3
} as const;

/** Smootherstep. */
export const darknessEdgeOpacity = (x: number): number => x * x * x * (x * (x * 6 - 15) + 10);

export class CinematicDarkness
{
    public opacity: number = 0;
    public shape: number = 0;
    public radius: number = 0;
    public verticalScale: number = 1;
    public innerRatio: number = 0;
    public targetId: number = -1;
    public targetCategory: number = 0;
    public centerOffsetX: number = 0;
    public centerOffsetY: number = 0;
    public transition: CinematicTween<CinematicDarkness> = null;

    public get lightsObjects(): boolean
    {
        return (this.shape === CinematicDarknessShape.ISOMETRIC_SELECTED_OBJECT) || (this.shape === CinematicDarknessShape.ISOMETRIC_ALL_OBJECTS);
    }

    /** How much an object at elliptical distance `distance` (1 is the edge) is lit. */
    public lightStrength(distance: number): number
    {
        const inner = Math.round(this.innerRatio);

        if(inner >= 254) return (distance < 1) ? 1 : 0;

        return 1 - darknessEdgeOpacity(Math.max(0, Math.min(1, ((distance * 255) - inner) / (255 - inner))));
    }
}
