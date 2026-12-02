import { ILinkEventTracker } from '@volt/api';

const linkTrackers: ILinkEventTracker[] = [];

export const AddLinkEventTracker = (tracker: ILinkEventTracker): void =>
{
    if(linkTrackers.indexOf(tracker) >= 0) return;

    linkTrackers.push(tracker);
};

export const RemoveLinkEventTracker = (tracker: ILinkEventTracker): void =>
{
    const index = linkTrackers.indexOf(tracker);

    if(index === -1) return;

    linkTrackers.splice(index, 1);
};

let linkFilter: ((link: string) => boolean) | null = null;

/** One filter sees each link first. When it returns true it takes the link, and the trackers do not get it. */
export const SetLinkEventFilter = (filter: ((link: string) => boolean) | null): void =>
{
    linkFilter = filter;
};

export const CreateLinkEvent = (link: string): void =>
{
    if(!link || (link === '')) return;

    if(linkFilter && linkFilter(link)) return;

    DispatchLinkEvent(link);
};

/** Gives the link to the trackers without the filter. */
export const DispatchLinkEvent = (link: string): void =>
{
    if(!link || (link === '')) return;

    for(const tracker of linkTrackers)
    {
        if(!tracker) continue;

        const prefix = tracker.eventUrlPrefix;

        if(prefix.length > 0)
        {
            if(link.substr(0, prefix.length) === prefix) tracker.linkReceived(link);
        }
        else
        {
            tracker.linkReceived(link);
        }
    }
};
