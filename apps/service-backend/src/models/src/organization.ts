import { Connection, Document, Schema, Model } from "mongoose";

export interface IOrganization extends Document {
  name: string;
  type: 'Partner';
  partnerId: string;
  authDetails?: {
    passkey: string;
  };
  loginURL: string;
}

const OrganizationSchema: Schema<IOrganization> = new Schema({
    name: { type: String, required: true },
    type: { type: String, enum: ['Partner'], required: true },
    partnerId: { type: String, required: true },
    authDetails: {
      selected: false, // Ensure the entire authDetails is excluded by default
      type: {
        passkey: { type: String },
      },
    },
    loginURL: { type: String, required: true },
  },
  { timestamps: true }
);


// Define and export the Organization model
export const organization = (connection: Connection): Model<IOrganization> =>
  connection.model<IOrganization>("Organization", OrganizationSchema);
