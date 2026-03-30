/** Per-store product listing: price, deal, and descriptions for inventory display. */
export interface IStoreProductConfig<_Id = string> {
  _id?: _Id;
  storeId: _Id;
  productId: _Id;
  ownerId: _Id;
  productPrice?: number | null;
  dealPrice?: number | null;
  dealDescription?: string;
  productDescription?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
