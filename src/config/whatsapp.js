// Keep the WhatsApp number configurable in one place.
export const WHATSAPP_PHONE = '919876543210';

export function buildWhatsAppUrl(message) {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`;
}

export const DEFAULT_ENQUIRY_MESSAGE = 'Hello KitchenCraft! I am interested in your products. Please share more details.';
