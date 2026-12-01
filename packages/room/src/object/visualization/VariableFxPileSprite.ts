import { AlphaTolerance, IRoomObjectSprite, IRoomObjectVariableFxPile, RoomObjectSpriteType } from '@volt/api';
import { CanvasSource, Texture } from 'pixi.js';
import { RoomObjectSprite } from './RoomObjectSprite';

/** Draws a wired variable fx pile as one room sprite just in front of its holder, so nearer avatars and furni cover it. */
export class VariableFxPileSprite
{
    public static RELATIVE_DEPTH: number = -0.2;
    public static STACK_GAP: number = 4;

    private _sprite: RoomObjectSprite = new RoomObjectSprite();
    private _pile: IRoomObjectVariableFxPile = null;
    private _texture: Texture = null;
    private _retiredTexture: Texture = null;
    private _version: number = -1;

    constructor(private _mouseHandled: boolean)
    {
        this._sprite.visible = false;
        this._sprite.tag = 'variable_fx';
        this._sprite.spriteType = RoomObjectSpriteType.DEFAULT;
        this._sprite.relativeDepth = VariableFxPileSprite.RELATIVE_DEPTH;
        this._sprite.alphaTolerance = (_mouseHandled ? AlphaTolerance.MATCH_OPAQUE_PIXELS : AlphaTolerance.MATCH_NOTHING);
        this._sprite.skipMouseHandling = !_mouseHandled;
        this._sprite.clickHandling = false;
    }

    public get sprite(): IRoomObjectSprite
    {
        return this._sprite;
    }

    public get active(): boolean
    {
        return (this._pile !== null);
    }

    /** Height of the pile above its bottom, in room pixels. */
    public get height(): number
    {
        return ((this._pile && this._pile.canvas && (this._pile.canvas.height > 0)) ? this._pile.anchorY : 0);
    }

    public setPile(pile: IRoomObjectVariableFxPile | null): void
    {
        this._pile = pile;
    }

    /** Puts the pile's bottom center on `x`, `y` (relative to the holder's location); true when the sprite changed. */
    public update(x: number, y: number, clickThrough: boolean = false): boolean
    {
        const pile = this._pile;
        const sprite = this._sprite;

        if(!pile || !pile.canvas || (pile.canvas.width <= 0) || (pile.canvas.height <= 0))
        {
            if(!sprite.visible) return false;

            sprite.visible = false;

            return true;
        }

        const counter = sprite.updateCounter;

        this.syncTexture(pile);

        const offsetX = (x - pile.anchorX);
        const offsetY = (y - pile.anchorY);

        if(sprite.offsetX !== offsetX) sprite.offsetX = offsetX;
        if(sprite.offsetY !== offsetY) sprite.offsetY = offsetY;
        if(!sprite.visible) sprite.visible = true;
        if(sprite.alpha !== 255) sprite.alpha = 255;

        const skipMouseHandling = (!this._mouseHandled || clickThrough);

        if(sprite.skipMouseHandling !== skipMouseHandling) sprite.skipMouseHandling = skipMouseHandling;

        return (sprite.updateCounter !== counter);
    }

    public dispose(): void
    {
        this._pile = null;
        this._sprite.texture = null;
        this.destroyTexture(this._texture);
        this.destroyTexture(this._retiredTexture);
        this._texture = null;
        this._retiredTexture = null;
    }

    private syncTexture(pile: IRoomObjectVariableFxPile): void
    {
        const canvas = pile.canvas;
        const texture = this._texture;
        const sameCanvas = texture && (texture.source.resource === canvas) && (texture.source.pixelWidth === canvas.width) && (texture.source.pixelHeight === canvas.height);

        if(!sameCanvas)
        {
            // The old texture may still be on screen until the canvas draws this frame.
            this.destroyTexture(this._retiredTexture);
            this._retiredTexture = texture;
            this._texture = new Texture({ source: new CanvasSource({ resource: canvas, scaleMode: 'nearest' }) });
            this._version = pile.version;
            this._sprite.texture = this._texture;

            return;
        }

        if(this._version === pile.version) return;

        this._version = pile.version;
        this._texture.source.update();
        this._texture.source.hitMapDirty = true;
        this._sprite.increaseUpdateCounter();
    }

    private destroyTexture(texture: Texture): void
    {
        if(texture && !texture.destroyed) texture.destroy(true);
    }
}
