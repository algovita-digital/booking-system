import { generateAiReply } from "@/lib/aiReply";
import { connectDB } from "@/lib/db";
import { buildBookingLink, normalizeWhatsAppDigits } from "@/lib/presets";
import { ensureSeeded } from "@/lib/seed";
import { BusinessConfig, type AutoReplyRule } from "@/models/BusinessConfig";
import { MessageLog, type MatchedRuleType } from "@/models/MessageLog";
import { Offering } from "@/models/Offering";

export interface SendWhatsAppResult {
  sent: boolean;
  mode: "live" | "demo";
  externalMessageId?: string;
  reason?: string;
}

export async function sendWhatsAppTextMessage(params: {
  to: string;
  body: string;
}): Promise<SendWhatsAppResult> {
  void params;
  return {
    sent: false,
    mode: "demo",
    reason: "Cloud API delivery is disabled; use a click-to-chat link.",
  };
}

export function matchAutoReplyRule(
  messageText: string,
  rules: AutoReplyRule[]
): AutoReplyRule | null {
  const normalized = messageText.trim().toLowerCase();
  if (!normalized) return null;

  for (const rule of rules) {
    const matched = rule.keywords.some((kw) => {
      const cleanKw = kw.trim().toLowerCase();
      return cleanKw.length > 0 && normalized.includes(cleanKw);
    });
    if (matched) {
      return rule;
    }
  }
  return null;
}

export interface ProcessInboundResult {
  status:
    | "duplicate"
    | "auto_reply_disabled"
    | "delivery_failed"
    | "replied";
  matchedRule?: MatchedRuleType;
  replyText?: string;
  delivery?: SendWhatsAppResult;
}

export async function processInboundWhatsAppMessage(params: {
  whatsappMessageId?: string;
  senderPhone: string;
  messageBody: string;
}): Promise<ProcessInboundResult> {
  await connectDB();
  await ensureSeeded();

  const cleanPhone = normalizeWhatsAppDigits(params.senderPhone) || params.senderPhone.trim();

  let inboundLogId: unknown;
  if (params.whatsappMessageId) {
    const existing = await MessageLog.findOne({
      whatsappMessageId: params.whatsappMessageId,
    }).lean();
    if (existing) {
      if (existing.deliveryStatus !== "failed" && existing.deliveryStatus !== "pending") {
        return { status: "duplicate" };
      }
      inboundLogId = existing._id;
    }
  }

  if (!inboundLogId) {
    try {
      const createdInbound = await MessageLog.create({
        ...(params.whatsappMessageId
          ? { whatsappMessageId: params.whatsappMessageId }
          : {}),
        senderPhone: cleanPhone,
        direction: "inbound",
        messageBody: params.messageBody,
        deliveryStatus: "pending",
      });
      inboundLogId = createdInbound._id;
    } catch (error: unknown) {
      const mongoError = error as { code?: number };
      if (mongoError?.code === 11000) {
        return { status: "duplicate" };
      }
      throw error;
    }
  }

  const config = await BusinessConfig.findOne().lean();
  if (!config || !config.autoReplyEnabled) {
    await MessageLog.findByIdAndUpdate(inboundLogId, {
      deliveryStatus: "disabled",
    });
    return { status: "auto_reply_disabled" };
  }

  const bookingUrl = buildBookingLink(config.bookingBaseUrl, cleanPhone);
  let replyText = "";
  let matchedRule: MatchedRuleType = "fallback";

  // 1. Keyword rules first
  const rule = matchAutoReplyRule(params.messageBody, config.autoReplyRules ?? []);
  if (rule) {
    matchedRule = "rule";
    replyText = rule.includeBookingLink
      ? `${rule.replyText}\n\nBook here: ${bookingUrl}`
      : rule.replyText;
  } else if (config.aiReplyEnabled) {
    // 2. Grounded Gemini AI fallback
    const offerings = await Offering.find({ isActive: true }).lean();
    const aiText = await generateAiReply({
      incomingText: params.messageBody,
      senderPhone: cleanPhone,
      config,
      offerings,
    });

    if (aiText) {
      matchedRule = "ai";
      replyText = aiText;
    }
  }

  // 3. Default fallback
  if (!replyText) {
    matchedRule = "fallback";
    replyText = `${config.defaultReplyText}\n\nBook here: ${bookingUrl}`;
  }

  await MessageLog.findByIdAndUpdate(inboundLogId, {
    matchedRule,
    deliveryStatus: "pending",
    $unset: { deliveryError: 1 },
  });

  const delivery = await sendWhatsAppTextMessage({
    to: cleanPhone,
    body: replyText,
  });

  const deliveryStatus = delivery.sent
    ? "sent"
    : delivery.mode === "demo"
      ? "demo"
      : "failed";
  await MessageLog.findByIdAndUpdate(inboundLogId, {
    deliveryStatus,
    ...(deliveryStatus === "failed"
      ? { deliveryError: delivery.reason ?? "WhatsApp delivery failed." }
      : {}),
  });

  if (delivery.sent || delivery.mode === "demo") {
    await MessageLog.create({
      ...(delivery.externalMessageId
        ? { whatsappMessageId: delivery.externalMessageId }
        : {}),
      senderPhone: cleanPhone,
      direction: "outbound",
      messageBody: replyText,
      matchedRule,
    });
  }

  return {
    status: deliveryStatus === "failed" ? "delivery_failed" : "replied",
    matchedRule,
    replyText,
    delivery,
  };
}
