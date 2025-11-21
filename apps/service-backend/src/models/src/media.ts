import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface IMedia<_Id = string> {
  _id?: _Id;
  filename: string;
  mimeType?: string;
  url: string;
  uploadedBy?: _Id;
  size?: number;
  tags?: string[];
  createdAt?: Date;
}

// MongoDB-specific type
type _Media = IMedia<Types.ObjectId>;

// ---- Main Schema ----
const MediaSchema = new Schema<_Media>(
  {
    filename: { type: String, required: true },
    mimeType: { type: String },
    url: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User" },
    size: { type: Number },
    tags: [{ type: String }],
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

// ---- Indexes ----
MediaSchema.index({ tags: 1 });

// ---- Exported Model Factory ----
export const media = (connection: Connection): Model<_Media> =>
  connection.model<_Media>("Media", MediaSchema);

