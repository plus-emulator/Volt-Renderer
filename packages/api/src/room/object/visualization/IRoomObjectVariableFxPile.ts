/** A wired variable fx pile drawn by the client: `anchorX`, `anchorY` is the pile's bottom center in canvas pixels. */
export interface IRoomObjectVariableFxPile
{
    readonly canvas: HTMLCanvasElement;
    readonly anchorX: number;
    readonly anchorY: number;
    /** Changes every time the canvas is drawn again. */
    readonly version: number;
}

export interface IRoomObjectVariableFxPileHolder
{
    setVariableFxPile(pile: IRoomObjectVariableFxPile | null): void;
}
