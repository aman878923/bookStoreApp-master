/**
 * Computes server-authoritative order line items and total amount from DB book records.
 * Rejects missing books or invalid prices.
 * @param {Array<{ bookId: string, quantity: number }>} requestedItems
 * @param {Map<string, { _id: unknown, price: number }>} bookMap
 * @returns {{ verifiedBooks: Array<{ book: unknown, quantity: number, price: number }>, totalAmount: number }}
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
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      const err = new Error(`Invalid catalog price for book: ${item.bookId}`);
      err.statusCode = 400;
      throw err;
    }

    verifiedTotal += unitPrice * item.quantity;
    verifiedBooks.push({
      book: dbBook._id,
      quantity: item.quantity,
      price: unitPrice,
    });
  }

  return {
    verifiedBooks,
    totalAmount: Number(verifiedTotal.toFixed(2)),
  };
};
