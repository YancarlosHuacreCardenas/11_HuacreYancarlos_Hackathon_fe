export interface ProductSale {
    productsSaleId?: number;
    categoryId: number;
    productName: string;
    price: number;
    availableStock: number;
    unitMeasurement: string;
    description: string;
    createdAt?: string;
    updatedAt?: string;
    deletedAt?: string;
    restoredAt?: string;
    category?: {
        categoryId: number;
        categoryName?: string;
        categoryType?: string;
        status?: string;
    };
}

