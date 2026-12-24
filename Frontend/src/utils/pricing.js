export const SHIPPING_FLAT_RATE = 4.99;
export const FREE_SHIPPING_THRESHOLD = 50;
export const TAX_RATE = 0.08;

export const computeOrderTotals = (subtotal, discountAmount = 0) => {
  const safeSubtotal = Number(Math.max(0, Number(subtotal || 0)).toFixed(2));
  const safeDiscount = Number(
    Math.min(safeSubtotal, Math.max(0, Number(discountAmount || 0))).toFixed(2)
  );
  const discountedSubtotal = Number((safeSubtotal - safeDiscount).toFixed(2));
  const shippingCost =
    discountedSubtotal >= FREE_SHIPPING_THRESHOLD || discountedSubtotal === 0
      ? 0
      : SHIPPING_FLAT_RATE;
  const taxAmount = Number((discountedSubtotal * TAX_RATE).toFixed(2));
  const totalAmount = Number((discountedSubtotal + shippingCost + taxAmount).toFixed(2));

  return {
    subtotal: safeSubtotal,
    discountAmount: safeDiscount,
    shippingCost,
    taxAmount,
    totalAmount,
    amountForFreeShipping: Number(
      Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal).toFixed(2)
    ),
  };
};
