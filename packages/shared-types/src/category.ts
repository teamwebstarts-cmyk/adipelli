export type CategoryType = "store" | "products";

export interface ICategory<_Id = string> {
  _id?: _Id;
  name: string;
  type: CategoryType;
  icon: string;
  bgGradient: string;

}
