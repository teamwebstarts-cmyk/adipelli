import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface IMedia<T = Types.ObjectId> {
  _id?: T;
  filename: string;
  mimeType?: string;
  url: string;
  uploadedBy?: T;
  size?: number;
  tags?: string[];
  createdAt?: Date;
}

// ---- Main Schema ----
const MediaSchema = new Schema<IMedia>(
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
export const media = (connection: Connection): Model<IMedia> =>
  connection.model<IMedia>("Media", MediaSchema);

