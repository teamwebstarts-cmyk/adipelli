export interface IOrganization<_Id = string> {
  _id?: _Id;
  name: string;
  type: 'Partner';
  partnerId: string;
  authDetails?: {
    passkey: string;
  };
  loginURL: string;
}