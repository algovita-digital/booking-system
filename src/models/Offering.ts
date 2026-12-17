import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const OfferingSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    priceLabel: { type: String, required: true, trim: true },
    durationOrBatch: { type: String, required: true, trim: true },
    availableSlots: { type: [String], required: true, default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

OfferingSchema.index({ isActive: 1, category: 1 });

export type OfferingDocument = InferSchemaType<typeof OfferingSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Offering: Model<OfferingDocument> =
  (mongoose.models.Offering as Model<OfferingDocument>) ||
  mongoose.model<OfferingDocument>("Offering", OfferingSchema);
