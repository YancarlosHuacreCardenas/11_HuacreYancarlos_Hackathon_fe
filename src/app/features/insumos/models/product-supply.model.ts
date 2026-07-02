export interface ProductSupply {
  productId?: number;
  productName: string;
  description: string;
  price: number;
  availableStock: number;
  expiryDate: string; // ISO string 'YYYY-MM-DDTHH:MM:SS'
  unitMeasurement: string;
  productImage: string; // Base64 string representing the image (VARBINARY in backend)
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
  restoredAt?: string | null;

  category: {
    categoryId: number;
    categoryName?: string;
  };
}

export const CATEGORY_MAP: { [key: number]: string } = {
  1: 'Semillas',
  2: 'Fertilizantes',
  3: 'Herramientas',
  4: 'Insecticidas',
  5: 'Sustratos',
  6: 'Envases'
};

// Stock alarm thresholds mapped per category
export const MIN_STOCK_MAP: { [key: number]: number } = {
  1: 30,   // Semillas (mín. 30)
  2: 100,  // Fertilizantes (mín. 100)
  3: 10,   // Herramientas (mín. 10)
  4: 20,   // Insecticidas (mín. 20)
  5: 15,   // Sustratos (mín. 15)
  6: 500   // Envases (mín. 500)
};

// Map of default supplier names based on category (since DB doesn't have a direct supplier_id)
// This will display realistic supplier names dynamically just like the mockup!
export const CATEGORY_SUPPLIER_MAP: { [key: number]: string } = {
  1: 'AgroSemillas Perú SAC',
  2: 'FertiCampo EIRL',
  3: 'HerraAgro SRL',
  4: 'BioProtect Perú SAC',
  5: 'SustratosPro EIRL',
  6: 'Envases Agrícolas SAC'
};
