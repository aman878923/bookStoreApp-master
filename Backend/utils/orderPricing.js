export const SHIPPING_FLAT_RATE = 4.99;
export const FREE_SHIPPING_THRESHOLD = 50;
export const TAX_RATE = 0.08;

/**
 * Computes server-authoritative order line items, validates positive pricing and stock,
 * and returns subtotal before discounts/shipping/tax.
 * @param {Array<{ bookId: string, quantity: number }>} requestedItems
 * @param {Map<string, { _id: unknown, name?: string, price: number, stock?: number }>} bookMap
 * @returns {{ verifiedBooks: Array<{ book: unknown, quantity: number, price: number }>, subtotal: number, totalAmount: number }}
 */
export const computeVerifiedOrder = (requestedItems, bookMap) => {
  let verifiedTotal = 0;
  const verifiedBooks = [];

  for (const item of requestedItems) {
    const dbBook = bookMap.get(item.bookId);
    if (!dbBook) {
      const err = new Error(`Book not found: ${item.bookId}`);
      err.statusCode = 404;
      throw err;
    }

    const unitPrice = Number(dbBook.price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      const err = new Error(`Invalid catalog price for book: ${dbBook.name || item.bookId}`);
      err.statusCode = 400;
      throw err;
    }

    if (dbBook.stock !== undefined && dbBook.stock !== null) {
      const available = Number(dbBook.stock);
      if (!Number.isFinite(available) || available < item.quantity) {
        const err = new Error(
          `Insufficient stock for "${dbBook.name || item.bookId}" (${Math.max(0, available)} left)`
        );
        err.statusCode = 409;
        throw err;
      }
    }

    verifiedTotal += unitPrice * item.quantity;
    verifiedBooks.push({
      book: dbBook._id,
      quantity: item.quantity,
      price: unitPrice,
    });
  }

  const roundedSubtotal = Number(verifiedTotal.toFixed(2));
  return {
    verifiedBooks,
    subtotal: roundedSubtotal,
    totalAmount: roundedSubtotal,
  };
};

export const evaluateCoupon = (coupon, subtotal, now = new Date()) => {
  if (!coupon) {
    return { valid: false, discountAmount: 0, reason: "Coupon code not found" };
  }
  if (!coupon.active) {
    return { valid: false, discountAmount: 0, reason: "This coupon is no longer active" };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { valid: false, discountAmount: 0, reason: "This coupon has expired" };
  }
  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    Number(coupon.usedCount || 0) >= Number(coupon.usageLimit)
  ) {
    return { valid: false, discountAmount: 0, reason: "This coupon has reached its usage limit" };
  }

  const minOrder = Number(coupon.minOrderAmount || 0);
  if (subtotal < minOrder) {
    return {
      valid: false,
      discountAmount: 0,
      reason: `Minimum order of $${minOrder.toFixed(2)} required for ${coupon.code}`,
    };
  }

  let rawDiscount = 0;
  if (coupon.discountType === "percentage") {
    rawDiscount = subtotal * (Number(coupon.value) / 100);
  } else {
    rawDiscount = Number(coupon.value);
  }

  const discountAmount = Number(Math.min(subtotal, Math.max(0, rawDiscount)).toFixed(2));
  return {
    valid: true,
    discountAmount,
    code: coupon.code,
    discountType: coupon.discountType,
    value: Number(coupon.value),
    reason: null,
  };
};

export const computeOrderPricing = ({ subtotal, discountAmount = 0 }) => {
  const safeSubtotal = Number(Math.max(0, Number(subtotal || 0)).toFixed(2));
  const safeDiscount = Number(Math.min(safeSubtotal, Math.max(0, Number(discountAmount || 0))).toFixed(2));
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
  };
};

export const canCancelOrder = (order) => Boolean(order && order.status === "pending");
