export interface IProductData
{
    type: string;
    name: string;
    /** The name that the hotel gave, when the text filter changed `name`. */
    hotelName?: string;
    description: string;
}
