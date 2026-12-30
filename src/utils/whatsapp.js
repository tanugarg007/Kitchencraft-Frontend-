export const waLink = (number, message) => {
  const n = (number || "").replace(/[^0-9]/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
};

export const telLink = (phone) => `tel:${(phone || "").replace(/\s/g, "")}`;

export const productEnquiryMsg = (productName, productUrl) =>
  `Hi, I'm interested in "${productName}". Please share wholesale price and MOQ. ${productUrl}`;