const formatCurrency = (amount) => `$${Number(amount || 0).toFixed(2)}`;

export const formatCatalogContext = (books = [], maxItems = 25) => {
  if (!Array.isArray(books) || books.length === 0) {
    return "Catalog is currently empty.";
  }

  return books
    .slice(0, maxItems)
    .map((book) => {
      const priceLabel = Number(book.price) === 0 ? "Free" : formatCurrency(book.price);
      const summary = book.title ? ` — ${String(book.title).slice(0, 80)}` : "";
      return `- ${book.name} [${book.category || "General"}] (${priceLabel})${summary}`;
    })
    .join("\n");
};

export const formatOrderContext = (orders = [], maxItems = 5) => {
  if (!Array.isArray(orders) || orders.length === 0) {
    return "No recent orders for this user.";
  }

  return orders
    .slice(0, maxItems)
    .map((order) => {
      const dateStr = order.createdAt
        ? new Date(order.createdAt).toISOString().slice(0, 10)
        : "unknown date";
      const titles = (order.books || [])
        .map((item) => {
          const name = item?.book?.name || "Book";
          return `${name} x${item.quantity}`;
        })
        .join(", ");
      return `- Order ${String(order._id).slice(-6)} (${dateStr}): ${order.status}, total ${formatCurrency(order.totalAmount)} [${titles}]`;
    })
    .join("\n");
};

export const formatConversationHistory = (messages = [], maxTurns = 10) => {
  if (!Array.isArray(messages) || messages.length === 0) {
    return "No prior messages in this session.";
  }

  return messages
    .slice(-maxTurns)
    .map((msg) => {
      const speaker = msg.sender === "user" ? "Customer" : "Assistant";
      return `${speaker}: ${String(msg.content || "").trim()}`;
    })
    .join("\n");
};

export const buildBookstoreContextPrompt = ({
  userMessage,
  history = [],
  catalogBooks = [],
  userOrders = [],
}) => {
  const catalogBlock = formatCatalogContext(catalogBooks);
  const ordersBlock = formatOrderContext(userOrders);
  const historyBlock = formatConversationHistory(history);

  return [
    "You are the helpful AI assistant for BookWonder, an online bookstore.",
    "Use the live store catalog and the signed-in customer's recent orders below when answering.",
    "Only claim books are in stock at BookWonder if they appear in the catalog list; otherwise clearly note you're suggesting a general title.",
    "Keep answers concise, friendly, and well-structured using short bullet points when listing books.",
    "",
    "### Store Catalog",
    catalogBlock,
    "",
    "### Customer Recent Orders",
    ordersBlock,
    "",
    "### Conversation History",
    historyBlock,
    "",
    `Customer: ${String(userMessage || "").trim()}`,
    "Assistant:",
  ].join("\n");
};
