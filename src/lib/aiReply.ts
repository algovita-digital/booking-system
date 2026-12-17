import type { BusinessConfigDocument } from "@/models/BusinessConfig";
import type { OfferingDocument } from "@/models/Offering";

interface GenerateAiReplyInput {
  incomingText: string;
  senderPhone: string;
  config: Pick<
    BusinessConfigDocument,
    "businessName" | "niche" | "phone" | "address" | "workingHours" | "bookingBaseUrl"
  >;
  offerings: Array<
    Pick<
      OfferingDocument,
      "title" | "category" | "priceLabel" | "durationOrBatch" | "availableSlots" | "isActive"
    >
  >;
}

export async function generateAiReply({
  incomingText,
}: GenerateAiReplyInput): Promise<string | null> {
  void incomingText;
  return null;
}
