import { Connection, Model, Schema, Document, Types } from "mongoose";

export interface IFavorite extends Document {
    user: Types.ObjectId;
    station: Types.ObjectId;
    createdAt: Date;
}

const FavoriteSchema = new Schema<IFavorite>(
    {
        user: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        station: {
            type: Schema.Types.ObjectId,
            ref: "Store",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

// Prevent duplicate likes from same user for same station
FavoriteSchema.index({ user: 1, station: 1 }, { unique: true });

export const favorite = (connection: Connection): Model<IFavorite> =>
    connection.model<IFavorite>("Favorite", FavoriteSchema);
