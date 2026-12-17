import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const MessageLogSchema = new Schema(
  {
    whatsappMessageId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    senderPhone: { type: String, required: true, trim: true },
    direction: {
      type: String,
      enum: ["inbound", "outbound"],
      required: true,
    },
    messageBody: { type: String, required: true },
    matchedRule: {
      type: String,
      enum: ["rule", "ai", "fallback"],
      required: false,
    },
    deliveryStatus: {
      type: String,
      enum: ["pending", "sent", "failed", "demo", "disabled"],
      required: false,
    },
    deliveryError: { type: String, trim: true, required: false },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

MessageLogSchema.index({ createdAt: -1 });
MessageLogSchema.index({ senderPhone: 1, createdAt: -1 });

export type MessageDirection = "inbound" | "outbound";
export type MatchedRuleType = "rule" | "ai" | "fallback";
export type MessageDeliveryStatus =
  | "pending"
  | "sent"
  | "failed"
  | "demo"
  | "disabled";

export type MessageLogDocument = InferSchemaType<typeof MessageLogSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const MessageLog: Model<MessageLogDocument> =
  (mongoose.models.MessageLog as Model<MessageLogDocument>) ||
  mongoose.model<MessageLogDocument>("MessageLog", MessageLogSchema);
