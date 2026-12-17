import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const BookingSchema = new Schema(
  {
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    offeringId: {
      type: Schema.Types.ObjectId,
      ref: "Offering",
      required: true,
    },
    offeringTitle: { type: String, required: true, trim: true },
    bookingDate: { type: String, required: true, trim: true }, // YYYY-MM-DD
    timeSlot: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    source: {
      type: String,
      enum: ["web", "whatsapp"],
      default: "web",
    },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

BookingSchema.index({ bookingDate: 1, status: 1 });
BookingSchema.index({ createdAt: -1 });
BookingSchema.index(
  { offeringId: 1, bookingDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ["pending", "confirmed"] },
    },
  }
);

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type BookingSource = "web" | "whatsapp";

export type BookingDocument = InferSchemaType<typeof BookingSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const Booking: Model<BookingDocument> =
  (mongoose.models.Booking as Model<BookingDocument>) ||
  mongoose.model<BookingDocument>("Booking", BookingSchema);
