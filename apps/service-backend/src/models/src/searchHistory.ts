import { Connection, Model, Schema, Types } from "mongoose";

export type ObjectId = Types.ObjectId;

export type SearchType = "product" | "store" | "mixed";

export interface ISearchResultRef {
  id?: string;
  type?: SearchType;
  name?: string;
  extra?: Record<string, any>;
}

export interface ISearchHistory {
  _id?: ObjectId;
  userId?: ObjectId;
  query: string;    
  normalizedQuery?: string; 
  type: SearchType;
  products?: ISearchResultRef[];
  selected?: ISearchResultRef | null;
  store?: ISearchResultRef | null;
  placeLocation?: {   
    type: "Point";
    coordinates: [number, number]; 
  } | null;
  sessionToken?: string;
  device?: string;
  ip?: string; 
  meta?: Record<string, any>;
  createdAt?: Date;
}

const SearchResultRefSchema = new Schema(
  {
    id: { type: String },
    type: { type: String },
    name: { type: String },
    extra: { type: Schema.Types.Mixed },
  },
  { _id: false }
);

const SearchHistorySchema = new Schema<ISearchHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true, sparse: true },
    query: { type: String, required: true },
    normalizedQuery: { type: String, index: true }, // lowercase trimmed version for grouping/fast match
    type: { type: String, enum: ["product", "store", "mixed"], required: true, index: true },
    products: { type: [SearchResultRefSchema], default: [] }, // top results the user saw
    selected: { type: SearchResultRefSchema, default: null },
    store: { type: SearchResultRefSchema, default: null },
    placeLocation: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: undefined }, // [lng, lat]
    },
    sessionToken: { type: String, index: true, sparse: true },
    device: { type: String },
    ip: { type: String },
    meta: { type: Schema.Types.Mixed },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: false } // only store createdAt
  }
);

// Indexes for common queries
SearchHistorySchema.index({ userId: 1, createdAt: -1 });               // user history (recent)
SearchHistorySchema.index({ normalizedQuery: 1, type: 1, createdAt: -1 }); // group queries by normalized text
SearchHistorySchema.index({ "store.id": 1 });                         // quickly fetch history by store/placeId
SearchHistorySchema.index({ "products.id": 1 });                      // quickly fetch by product id
SearchHistorySchema.index({ placeLocation: "2dsphere" });             // geo queries if needed

export const searchHistory = (connection: Connection): Model<ISearchHistory> =>
  connection.model<ISearchHistory>("SearchHistory", SearchHistorySchema);
