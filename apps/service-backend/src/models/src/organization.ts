import { Connection, Schema, Model } from "mongoose";
import {IOrganization} from "@adipeli/shared-types/src/organization"

const OrganizationSchema: Schema<IOrganization> = new Schema({
    _id: { type: Schema.Types.ObjectId, auto: true },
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
