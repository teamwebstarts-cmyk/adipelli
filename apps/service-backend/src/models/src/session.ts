import { Connection, Model, Schema, Types } from "mongoose";

// ---- Interfaces ----
export interface ISession<_Id = string> {
  _id?: _Id;
  userId: _Id;
  deviceId?: string;
  jwtId: string;
  lastSeenAt?: Date;
}

// MongoDB-specific type
type _Session = ISession<Types.ObjectId>;

// ---- Main Schema ----
const SessionSchema = new Schema<_Session>(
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
export const session = (connection: Connection): Model<_Session> =>
  connection.model<_Session>("Session", SessionSchema);

