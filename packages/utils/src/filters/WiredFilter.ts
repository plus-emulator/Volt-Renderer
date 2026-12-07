import { Color, ColorSource, Filter, FilterSystem, GlProgram, RenderSurface, Texture } from 'pixi.js';

export type WiredFilterChannels = [ number, number, number ];

export interface WiredFilterOptions
{
    /** The colour of the outline pixels: black, or nearly black in red and green. */
    lineColor: ColorSource;
    /** Mixed into every other pixel at 28%. Not used when `scale` or `offset` is given. */
    color?: ColorSource;
    /** Every other pixel becomes `rgb * scale + offset` per channel, like a colour matrix. */
    scale?: WiredFilterChannels;
    offset?: WiredFilterChannels;
    /** Multiplies the alpha of every pixel. */
    alpha?: number;
}

const COLOR_MIX = 0.28;

export class WiredFilter extends Filter
{
    public static readonly DEFAULT_OPTIONS: WiredFilterOptions = {
        lineColor: 0x000000,
        color: 0x000000,
    };

    public uniforms: {
        uLineColor: Float32Array,
        uScale: Float32Array,
        uOffset: Float32Array,
        uAlpha: number
    };

    private _lineColor!: Color;
    private _color!: Color;

    constructor(options: WiredFilterOptions)
    {
        options = { ...WiredFilter.DEFAULT_OPTIONS, ...options };

        const glProgram = GlProgram.from({
            vertex: `in vec2 aPosition;
            out vec2 vTextureCoord;
            
            uniform vec4 uInputSize;
            uniform vec4 uOutputFrame;
            uniform vec4 uOutputTexture;
            
            vec4 filterVertexPosition( void )
            {
                vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
                
                position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
                position.y = position.y * (2.0*uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
            
                return vec4(position, 0.0, 1.0);
            }
            
            vec2 filterTextureCoord( void )
            {
                return aPosition * (uOutputFrame.zw * uInputSize.zw);
            }
            
            void main(void)
            {
                gl_Position = filterVertexPosition();
                vTextureCoord = filterTextureCoord();
            }`,
            fragment: `
            in vec2 vTextureCoord;
            out vec4 finalColor;

            uniform sampler2D uTexture;
            uniform vec3 uLineColor;
            uniform vec3 uScale;
            uniform vec3 uOffset;
            uniform float uAlpha;

            void main(void) {
                vec4 currentColor = texture(uTexture, vTextureCoord);

                if(currentColor.a <= 0.0) {
                    finalColor = vec4(0.0);
                    return;
                }

                // The texture holds premultiplied colour; the colour maths works on the plain colour.
                vec3 color = currentColor.rgb / currentColor.a;
                // Habbo's furnitureFilter only tests red and green for the outline.
                bool isLine = (color.r < (4.0 / 255.0)) && (color.g < (2.0 / 255.0));
                vec3 result = isLine ? uLineColor : clamp((color * uScale) + uOffset, 0.0, 1.0);
                float alpha = currentColor.a * uAlpha;

                finalColor = vec4(result * alpha, alpha);
            }
            `,
            name: 'wired-filter',
        });

        super({
            gpuProgram: null,
            glProgram,
            resources: {
                planeMaskUniforms: {
                    uLineColor: { value: new Float32Array(3), type: 'vec3<f32>' },
                    uScale: { value: new Float32Array(3), type: 'vec3<f32>' },
                    uOffset: { value: new Float32Array(3), type: 'vec3<f32>' },
                    uAlpha: { value: 1, type: 'f32' }
                },
            },
        });

        this.uniforms = this.resources.planeMaskUniforms.uniforms;

        this._lineColor = new Color();
        this._color = new Color();

        this.lineColor = options.lineColor ?? 0x000000;

        if(options.scale || options.offset)
        {
            this.scale = options.scale ?? [ 1, 1, 1 ];
            this.offset = options.offset ?? [ 0, 0, 0 ];
        }
        else this.color = options.color ?? 0x000000;

        this.alpha = options.alpha ?? 1;
    }

    public apply(
        filterManager: FilterSystem,
        input: Texture,
        output: RenderSurface,
        clearMode: boolean,
    ): void
    {

        filterManager.applyFilter(this, input, output, clearMode);
    }

    public get lineColor(): ColorSource
    {
        return this._lineColor.value;
    }

    public set lineColor(value: ColorSource)
    {
        this._lineColor.setValue(value);

        const [r, g, b] = this._lineColor.toArray();

        this.uniforms.uLineColor[0] = r;
        this.uniforms.uLineColor[1] = g;
        this.uniforms.uLineColor[2] = b;
    }

    public get color(): ColorSource
    {
        return this._color.value;
    }

    public set color(value: ColorSource)
    {
        this._color.setValue(value);

        const [r, g, b] = this._color.toArray();

        this.scale = [ (1 - COLOR_MIX), (1 - COLOR_MIX), (1 - COLOR_MIX) ];
        this.offset = [ (r * COLOR_MIX), (g * COLOR_MIX), (b * COLOR_MIX) ];
    }

    public get scale(): WiredFilterChannels
    {
        return [ ...this.uniforms.uScale ] as WiredFilterChannels;
    }

    public set scale(value: WiredFilterChannels)
    {
        this.uniforms.uScale.set(value);
    }

    public get offset(): WiredFilterChannels
    {
        return [ ...this.uniforms.uOffset ] as WiredFilterChannels;
    }

    public set offset(value: WiredFilterChannels)
    {
        this.uniforms.uOffset.set(value);
    }

    public get alpha(): number
    {
        return this.uniforms.uAlpha;
    }

    public set alpha(value: number)
    {
        this.uniforms.uAlpha = value;
    }
}
