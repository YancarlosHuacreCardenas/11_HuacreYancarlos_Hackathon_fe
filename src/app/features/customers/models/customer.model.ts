export interface Customer {

  idCustomer?: number;

  customerName: string;
  customerLastname: string;
  customerType: string;

  documentType: string;
  documentNumber: string;

  email: string;
  phone: string;
  address: string;

  status: boolean;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
  restoredAt?: string;

  ubigeo: {
    ubigeoCode: number;
    department?: string;
    province?: string;
    district?: string;
  };
}