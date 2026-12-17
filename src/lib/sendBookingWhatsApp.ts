interface WhatsAppBookingLinkParams {
  phone: string;
  customerName: string;
  offeringTitle: string;
  bookingDate: string;
  timeSlot: string;
  bookingId?: string;
  status?: string;
}

export function normalizeWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppBookingLink({
  phone,
  customerName,
  offeringTitle,
  bookingDate,
  timeSlot,
  bookingId,
  status,
}: WhatsAppBookingLinkParams): string | null {
  const recipient = normalizeWhatsAppPhone(phone);
  if (!recipient) return null;

  const details = [
    "You are booked!",
    "",
    `Name: ${customerName}`,
    `Service/Course: ${offeringTitle}`,
    `Date: ${bookingDate}`,
    `Time: ${timeSlot}`,
    ...(bookingId ? [`Booking ID: ${bookingId}`] : []),
    ...(status ? [`Status: ${status}`] : []),
  ].join("\n");

  return `https://wa.me/${recipient}?text=${encodeURIComponent(details)}`;
}
