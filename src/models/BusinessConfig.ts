import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const AutoReplyRuleSchema = new Schema(
  {
    id: { type: String, required: true, trim: true },
    keywords: { type: [String], required: true, default: [] },
    replyText: { type: String, required: true, trim: true },
    includeBookingLink: { type: Boolean, default: true },
  },
  { _id: false }
);

const BusinessConfigSchema = new Schema(
  {
    businessName: { type: String, required: true, trim: true },
    niche: {
      type: String,
      enum: ["salon", "parlor", "institute"],
      required: true,
      default: "salon",
    },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    workingHours: { type: String, required: true, trim: true },
    autoReplyEnabled: { type: Boolean, default: true },
    aiReplyEnabled: { type: Boolean, default: true },
    autoReplyRules: { type: [AutoReplyRuleSchema], default: [] },
    defaultReplyText: {
      type: String,
      required: true,
      trim: true,
      default:
        "Thank you for messaging us. Please use the booking link below to check available slots or schedule your visit.",
    },
    bookingBaseUrl: {
      type: String,
      required: true,
      trim: true,
      default: "http://localhost:3000",
    },
  },
  { timestamps: true }
);

export type AutoReplyRule = {
  id: string;
  keywords: string[];
  replyText: string;
  includeBookingLink: boolean;
};

export type BusinessNiche = "salon" | "parlor" | "institute";

export type BusinessConfigDocument = InferSchemaType<typeof BusinessConfigSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const BusinessConfig: Model<BusinessConfigDocument> =
  (mongoose.models.BusinessConfig as Model<BusinessConfigDocument>) ||
  mongoose.model<BusinessConfigDocument>("BusinessConfig", BusinessConfigSchema);
