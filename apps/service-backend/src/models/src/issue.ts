import { Connection, Model, Schema, Types } from "mongoose";

const IssueCommentSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const IssueSchema = new Schema(
  {
    _id: { type: Schema.Types.ObjectId, auto: true },
    entityType: { type: String, required: true, index: true },
    entityId: { type: Schema.Types.ObjectId, required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved", "closed"],
      default: "open",
      index: true,
    },
    comments: [IssueCommentSchema],
  },
  { timestamps: true, versionKey: false }
);

IssueSchema.index({ entityType: 1, entityId: 1 });
IssueSchema.index({ userId: 1, createdAt: -1 });

export const issue = (connection: Connection): Model<any> =>
  connection.model("Issue", IssueSchema);
