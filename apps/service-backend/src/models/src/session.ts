import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface ISession<T = Types.ObjectId> {
  _id?: T;
  userId: T;
  deviceId?: string;
  jwtId: string;
  lastSeenAt?: Date;
}

// ---- Main Schema ----
const SessionSchema = new Schema<ISession>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    deviceId: { type: String },
    jwtId: { type: String, required: true, unique: true },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

// ---- Indexes ----
SessionSchema.index({ jwtId: 1 }, { unique: true });
SessionSchema.index({ lastSeenAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }); // auto-expire after 30 days

// ---- Exported Model Factory ----
export const session = (connection: Connection): Model<ISession> =>
  connection.model<ISession>("Session", SessionSchema);

