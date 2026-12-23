import { AvatarSetType, IAssetManager, IAvatarEffectListener, IAvatarFigureContainer, IAvatarImage, IAvatarImageListener, IAvatarRenderManager, IFigureData, IFigurePartSet, IGraphicAsset, IStructureData } from '@volt/api';
import { GetAssetManager } from '@volt/assets';
import { GetConfiguration } from '@volt/configuration';
import { GetEventDispatcher, VoltEventType } from '@volt/events';
import { loadGamedata } from '@volt/utils';
import { AvatarAssetDownloadManager } from './AvatarAssetDownloadManager';
import { AvatarFigureContainer } from './AvatarFigureContainer';
import { AvatarFigureShare, AvatarImage } from './AvatarImage';
import { AvatarStructure } from './AvatarStructure';
import { BlockedAvatarImage } from './BlockedAvatarImage';
import { EffectAssetDownloadManager } from './EffectAssetDownloadManager';
import { FigureDataContainer } from './FigureDataContainer';
import { PlaceHolderAvatarImage } from './PlaceHolderAvatarImage';
import { AssetAliasCollection } from './alias';
import { AvatarAtlasCompositor } from './cache/AvatarAtlasCompositor';
import { AvatarFrameTextureCache } from './cache/AvatarFrameTextureCache';
import { AvatarImageCache } from './cache/AvatarImageCache';
import { HabboAvatarAnimations } from './data/HabboAvatarAnimations';
import { HabboAvatarDanceSixSeven } from './data/HabboAvatarDanceSixSeven';
import { HabboAvatarGeometry } from './data/HabboAvatarGeometry';
import { HabboAvatarPartSets } from './data/HabboAvatarPartSets';

export class AvatarRenderManager implements IAvatarRenderManager
{
    private static DEFAULT_FIGURE: string = 'hd-99999-99999';

    private _structure: AvatarStructure = new AvatarStructure(this);
    private _aliasCollection: AssetAliasCollection = new AssetAliasCollection(this, GetAssetManager());
    private _avatarAssetDownloadManager: AvatarAssetDownloadManager = new AvatarAssetDownloadManager(GetAssetManager(), this._structure);
    private _effectAssetDownloadManager: EffectAssetDownloadManager = new EffectAssetDownloadManager(GetAssetManager(), this._structure);

    private _placeHolderFigure: AvatarFigureContainer = new AvatarFigureContainer(AvatarRenderManager.DEFAULT_FIGURE);
    private _aliasResetCallback: () => void = null;
    private _frameTextures: AvatarFrameTextureCache = new AvatarFrameTextureCache();
    private _compositor: AvatarAtlasCompositor = new AvatarAtlasCompositor();
    private _figureShares: Map<string, AvatarFigureShare> = new Map();

    public async init(): Promise<void>
    {
        this._structure?.initGeometry(HabboAvatarGeometry.geometry);
        this._structure?.initPartSets(HabboAvatarPartSets.partSets);

        this._structure?.initAnimation(HabboAvatarAnimations.animations);

        this._aliasCollection.init();

        // Store callback for cleanup
        this._aliasResetCallback = () =>
        {
            this._aliasCollection.reset();
            AvatarImageCache.clearResolvedAssets();
        };
        GetEventDispatcher().addEventListener(VoltEventType.AVATAR_ASSET_LOADED, this._aliasResetCallback);
        GetEventDispatcher().addEventListener(VoltEventType.AVATAR_EFFECT_LOADED, this._aliasResetCallback);

        // No avatar can be created until init resolves. Effect libraries register their animations
        // as they load, and an animation resolves its actions on registration, so effects wait for them.
        await Promise.all([
            this.loadActions().then(() => this._effectAssetDownloadManager.init()),
            this.loadFigureData(),
            this._avatarAssetDownloadManager.init()
        ]);
    }

    public dispose(): void
    {
        // Remove event listeners
        if(this._aliasResetCallback)
        {
            GetEventDispatcher().removeEventListener(VoltEventType.AVATAR_ASSET_LOADED, this._aliasResetCallback);
            GetEventDispatcher().removeEventListener(VoltEventType.AVATAR_EFFECT_LOADED, this._aliasResetCallback);
            this._aliasResetCallback = null;
        }

        // Dispose download managers
        this._avatarAssetDownloadManager?.dispose();
        this._effectAssetDownloadManager?.dispose();
        this._frameTextures.dispose();
        this._compositor.dispose();
    }

    private async loadActions(): Promise<void>
    {
        const defaultActions = GetConfiguration().getValue<string>('avatar.default.actions');

        if(defaultActions) this._structure.initActions(GetAssetManager(), defaultActions);

        const url = GetConfiguration().getValue<string>('avatar.actions.url');

        if(!url || !url.length) throw new Error('Missing "avatar.actions.url" in config — add the URL to your renderer-config.json');

        try
        {
            this._structure.updateActions(await loadGamedata(url));
        }
        catch (err)
        {
            throw new Error(`Could not load avatar actions from "${ url }" — check "avatar.actions.url" in renderer-config.json (${ err?.message || err })`);
        }

        // Animation frames resolve their action definitions on registration, so this needs the actions loaded.
        this._structure.registerAnimation({ [HabboAvatarDanceSixSeven.name]: HabboAvatarDanceSixSeven });
    }

    private async loadFigureData(): Promise<void>
    {
        const defaultFigureData = GetConfiguration().getValue<IFigureData>('avatar.default.figuredata');

        if(defaultFigureData) this._structure?.initFigureData(defaultFigureData);

        const url = GetConfiguration().getValue<string>('avatar.figuredata.url');

        if(!url || !url.length) throw new Error('Missing "avatar.figuredata.url" in config — add the URL to your renderer-config.json');

        try
        {
            this._structure.figureData.appendJSON(await loadGamedata(url));
        }
        catch (err)
        {
            throw new Error(`Could not load figure data from "${ url }" — check "avatar.figuredata.url" in renderer-config.json (${ err?.message || err })`);
        }

        this._structure.init();
    }

    public createFigureContainer(figure: string): IAvatarFigureContainer
    {
        return new AvatarFigureContainer(figure);
    }

    public isFigureContainerReady(container: IAvatarFigureContainer): boolean
    {
        if(!this._avatarAssetDownloadManager) return false;

        return this._avatarAssetDownloadManager.isAvatarFigureContainerReady(container);
    }

    public createAvatarImage(figure: string, size: string, gender: string, listener: IAvatarImageListener = null, effectListener: IAvatarEffectListener = null): IAvatarImage
    {
        if(!this._structure || !this._avatarAssetDownloadManager) return null;

        const figureContainer = new AvatarFigureContainer(figure);

        if(gender) this.validateAvatarFigure(figureContainer, gender);

        if(this._avatarAssetDownloadManager.isAvatarFigureContainerReady(figureContainer))
        {
            return new AvatarImage(this._structure, this._aliasCollection, figureContainer, size, this._effectAssetDownloadManager, effectListener, this._frameTextures, this._compositor, this.getFigureShare(figureContainer.getFigureString(), size));
        }

        this._avatarAssetDownloadManager.downloadAvatarFigure(figureContainer, listener);

        // Every placeholder wears the same figure, so they all share the cached frames.
        return new PlaceHolderAvatarImage(this._structure, this._aliasCollection, this._placeHolderFigure, size, this._effectAssetDownloadManager, this._frameTextures, this._compositor, this.getFigureShare(this._placeHolderFigure.getFigureString(), size));
    }

    public createBlockedAvatarImage(size: string, effectListener: IAvatarEffectListener = null): IAvatarImage
    {
        if(!this._structure) return null;

        return new BlockedAvatarImage(this._structure, this._aliasCollection, this._placeHolderFigure, size, this._effectAssetDownloadManager, effectListener, this._frameTextures, this._compositor, this.getFigureShare(this._placeHolderFigure.getFigureString(), size));
    }

    private getFigureShare(figure: string, size: string): AvatarFigureShare
    {
        const key = `${ size }|${ figure }`;

        let share = this._figureShares.get(key);

        if(!share)
        {
            share = { count: 0 };

            this._figureShares.set(key, share);
        }

        share.count++;

        // Forget figures nobody wears any more, now and then, so the map follows the room.
        if(this._figureShares.size > 8192)
        {
            for(const [shareKey, value] of this._figureShares)
            {
                if(value.count <= 0) this._figureShares.delete(shareKey);
            }
        }

        return share;
    }

    public get lastCompositionFlushMs(): number
    {
        return (this._compositor?.lastFlushMs ?? 0);
    }

    public get lastCompositionFlushJobs(): number
    {
        return (this._compositor?.lastFlushJobs ?? 0);
    }

    public flushCompositions(): void
    {
        this._compositor?.flush();
    }

    public downloadAvatarFigure(container: IAvatarFigureContainer, listener: IAvatarImageListener): void
    {
        if(!this._avatarAssetDownloadManager) return;

        this._avatarAssetDownloadManager.downloadAvatarFigure(container, listener);
    }

    private validateAvatarFigure(container: AvatarFigureContainer, gender: string): boolean
    {
        let isValid = false;

        const typeIds = this._structure.getMandatorySetTypeIds(gender, 2);

        if(typeIds)
        {
            const figureData = this._structure.figureData;

            for(const id of typeIds)
            {
                if(!container.hasPartType(id))
                {
                    const figurePartSet = this._structure.getDefaultPartSet(id, gender);

                    if(figurePartSet)
                    {
                        container.updatePart(id, figurePartSet.id, [0]);

                        isValid = true;
                    }
                }
                else
                {
                    const setType = figureData.getSetType(id);

                    if(setType)
                    {
                        const figurePartSet = setType.getPartSet(container.getPartSetId(id));

                        if(!figurePartSet)
                        {
                            const partSet = this._structure.getDefaultPartSet(id, gender);

                            if(partSet)
                            {
                                container.updatePart(id, partSet.id, [0]);

                                isValid = true;
                            }
                        }
                    }
                }
            }
        }

        return !(isValid);
    }

    public getFigureClubLevel(container: IAvatarFigureContainer, gender: string, searchParts: string[] = null): number
    {
        if(!this._structure) return 0;

        const figureData = this._structure.figureData;
        const parts = Array.from(container.getPartTypeIds());

        let clubLevel = 0;

        for(const part of parts)
        {
            const set = figureData.getSetType(part);

            if(!set) continue;

            const setId = container.getPartSetId(part);
            const partSet = set.getPartSet(setId);

            if(partSet)
            {
                clubLevel = Math.max(partSet.clubLevel, clubLevel);

                const palette = figureData.getPalette(set.paletteID);
                const colors = container.getPartColorIds(part);

                if(!palette) continue;

                for(const colorId of colors)
                {
                    const color = palette.getColor(colorId);

                    if(!color) continue;

                    clubLevel = Math.max(color.clubLevel, clubLevel);
                }
            }
        }

        if(!searchParts) searchParts = this._structure.getBodyPartsUnordered(AvatarSetType.FULL);

        for(const part of searchParts)
        {
            const set = figureData.getSetType(part);

            if(!set) continue;

            if(parts.indexOf(part) === -1) clubLevel = Math.max(set.optionalFromClubLevel(gender), clubLevel);
        }

        return clubLevel;
    }

    public isValidFigureSetForGender(setId: number, gender: string): boolean
    {
        const structure = this.structureData;
        const partSet = structure.getFigurePartSet(setId);

        return !!(partSet && ((partSet.gender.toUpperCase() === 'U') || (partSet.gender.toUpperCase() === gender.toUpperCase())));
    }

    public getFigureStringWithFigureIds(figure: string, gender: string, setIds: number[]): string
    {
        const container = new FigureDataContainer();

        container.loadAvatarData(figure, gender);

        const partSets: IFigurePartSet[] = this.resolveFigureSets(setIds);

        for(const partSet of partSets)
        {
            container.savePartData(partSet.type, partSet.id, container.getColourIds(partSet.type));
        }

        return container.getFigureString();
    }

    private resolveFigureSets(setIds: number[]): IFigurePartSet[]
    {
        const structure = this.structureData;
        const partSets: IFigurePartSet[] = [];

        for(const setId of setIds)
        {
            const partSet = structure.getFigurePartSet(setId);

            if(partSet) partSets.push(partSet);
        }

        return partSets;
    }

    public getMandatoryAvatarPartSetIds(gender: string, clubLevel: number): string[]
    {
        if(!this._structure) return null;

        return this._structure.getMandatorySetTypeIds(gender, clubLevel);
    }

    public getAssetByName(name: string): IGraphicAsset
    {
        return this._aliasCollection.getAsset(name);
    }

    public get assets(): IAssetManager
    {
        return GetAssetManager();
    }

    public get structure(): AvatarStructure
    {
        return this._structure;
    }

    public get structureData(): IStructureData
    {
        if(this._structure) return this._structure.figureData;

        return null;
    }

    public get downloadManager(): AvatarAssetDownloadManager
    {
        return this._avatarAssetDownloadManager;
    }
}
