import { describe, expect, it } from 'vitest';
import { CampaignsMessageParser } from './CampaignsMessageParser';

const wrapper = (values: unknown[]) => ({
    readInt: () => values.shift() as number,
    readString: () => values.shift() as string
});

describe('CampaignsMessageParser', () =>
{
    it('parses every field of a campaign in order, including currencies', () =>
    {
        const parser = new CampaignsMessageParser();

        parser.flush();

        const values = [
            1,
            'summer', 3600, 'Title', 'img.png', 'link',
            2, 'track_a', 'track_b',
            1, 'daily',
            'calendar_summer',
            2, 5, 105,
            'summer_shop'
        ];

        expect(parser.parse(wrapper(values) as any)).toBe(true);
        expect(values).toEqual([]);

        const campaign = parser.campaigns[0];

        expect(campaign.code).toBe('summer');
        expect(campaign.trackIds).toEqual(['track_a', 'track_b']);
        expect(campaign.questCategories).toEqual(['daily']);
        expect(campaign.calendarName).toBe('calendar_summer');
        expect(campaign.currencyTypes).toEqual([5, 105]);
        expect(campaign.currencyPage).toBe('summer_shop');
    });

    it('parses a campaign with no currencies', () =>
    {
        const parser = new CampaignsMessageParser();

        parser.flush();
        parser.parse(wrapper([1, 'c', 0, '', '', '', 0, 0, '', 0, '']) as any);

        expect(parser.campaigns[0].currencyTypes).toEqual([]);
        expect(parser.campaigns[0].currencyPage).toBe('');
    });
});
