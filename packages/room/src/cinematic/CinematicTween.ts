/** A linear tween of number properties from their value at creation to an end value. */
export class CinematicTween<T extends object>
{
    private readonly _target: T;
    private readonly _totalTime: number;
    private readonly _starts = new Map<keyof T, number>();
    private readonly _ends = new Map<keyof T, number>();
    private _time: number = 0;

    constructor(target: T, seconds: number)
    {
        this._target = target;
        this._totalTime = Math.max(0, seconds);
    }

    public animate(property: keyof T, endValue: number): void
    {
        this._starts.set(property, this._target[property] as number);
        this._ends.set(property, endValue);

        if(this._totalTime === 0) (this._target[property] as number) = endValue;
    }

    public advanceTime(seconds: number): void
    {
        if(this.isComplete) return;

        this._time = Math.min(this._totalTime, this._time + seconds);

        const ratio = (this._totalTime === 0) ? 1 : (this._time / this._totalTime);

        for(const [ property, end ] of this._ends)
        {
            const start = this._starts.get(property);

            (this._target[property] as number) = start + (end - start) * ratio;
        }
    }

    public getEndValue(property: keyof T): number
    {
        return this._ends.get(property) ?? NaN;
    }

    public get isComplete(): boolean
    {
        return this._time >= this._totalTime;
    }

    public get totalTime(): number
    {
        return this._totalTime;
    }
}
