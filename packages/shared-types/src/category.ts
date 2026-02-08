export interface ICategory<_Id = string> {
  _id?: _Id;
  name: string;
  icon: string;
  bgGradient: string;
  type: 'product' | 'store';
}
