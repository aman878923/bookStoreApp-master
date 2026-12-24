import test from "node:test";
import assert from "node:assert/strict";

import {
  ALLOWED_ORDER_STATUSES,
  isValidOrderStatus,
  isSafeBookImageUrl,
  validateBookInput,
  validateAddressInput,
  validateNotificationPreferences,
  resolveAdminSeedConfig,
} from "../utils/validation.js";
import {
  computeVerifiedOrder,
  evaluateCoupon,
  computeOrderPricing,
  canCancelOrder,
  SHIPPING_FLAT_RATE,
  FREE_SHIPPING_THRESHOLD,
} from "../utils/orderPricing.js";
import {
  formatCatalogContext,
  formatOrderContext,
  formatConversationHistory,
  buildBookstoreContextPrompt,
} from "../utils/chatContext.js";
import {
  escapeRegex,
  buildBookQueryFilter,
  buildBookSortStage,
} from "../utils/bookQuery.js";

test("isValidOrderStatus accepts only defined lifecycle statuses", () => {
  for (const status of ALLOWED_ORDER_STATUSES) {
    assert.equal(isValidOrderStatus(status), true);
  }
  assert.equal(isValidOrderStatus("refunded"), false);
  assert.equal(isValidOrderStatus(""), false);
  assert.equal(isValidOrderStatus(null), false);
});

test("isSafeBookImageUrl allows only http and https URLs", () => {
  assert.equal(isSafeBookImageUrl("https://example.com/cover.jpg"), true);
  assert.equal(isSafeBookImageUrl("http://localhost:4000/cover.png"), true);
  assert.equal(isSafeBookImageUrl("javascript:alert(1)"), false);
  assert.equal(isSafeBookImageUrl("data:text/html,<script>"), false);
  assert.equal(isSafeBookImageUrl("not-a-url"), false);
});

test("validateBookInput enforces paid physical books and validates metadata", () => {
  const validCreate = validateBookInput({
    name: "  Dune  ",
    author: " Frank Herbert ",
    title: "Epic sci-fi classic",
    category: "Science Fiction",
    price: "14.99",
    stock: "12",
    isbn: "978-0-441-17271-9",
    pages: "688",
    image: "https://example.com/dune.jpg",
  });
  assert.equal(validCreate.valid, true);
  assert.deepEqual(validCreate.data, {
    name: "Dune",
    author: "Frank Herbert",
    title: "Epic sci-fi classic",
    category: "Science Fiction",
    price: 14.99,
    stock: 12,
    isbn: "978-0-441-17271-9",
    pages: 688,
    image: "https://example.com/dune.jpg",
  });

  const rejectedFree = validateBookInput({
    name: "Free Guide",
    title: "Should fail",
    category: "Free",
    price: 0,
    image: "https://example.com/cover.jpg",
  });
  assert.equal(rejectedFree.valid, false);
  assert.ok(rejectedFree.errors.some((e) => e.includes("Free or e-book")));
  assert.ok(rejectedFree.errors.some((e) => e.includes("greater than $0.00")));

  const rejectedEbook = validateBookInput({ category: "e-book" }, { partial: true });
  assert.equal(rejectedEbook.valid, false);

  const validPartial = validateBookInput({ price: 19.5, stock: 5 }, { partial: true });
  assert.equal(validPartial.valid, true);
  assert.deepEqual(validPartial.data, { price: 19.5, stock: 5 });
});

test("validateAddressInput and validateNotificationPreferences enforce required fields", () => {
  assert.equal(validateAddressInput({ street: "123 Main" }).valid, false);

  const addr = validateAddressInput({
    label: " Studio ",
    street: " 123 Main St ",
    city: "Austin",
    state: "TX",
    zipCode: "78701",
    country: "US",
    isDefault: true,
  });
  assert.equal(addr.valid, true);
  assert.equal(addr.data.label, "Studio");
  assert.equal(addr.data.street, "123 Main St");
  assert.equal(addr.data.isDefault, true);

  assert.equal(validateNotificationPreferences({}).valid, false);
  assert.deepEqual(
    validateNotificationPreferences({ orderUpdates: false, newsletter: true }).data,
    { orderUpdates: false, newsletter: true }
  );
});

test("evaluateCoupon, computeOrderPricing, stock check, and canCancelOrder behave accurately", () => {
  const bookMap = new Map([["b1", { _id: "b1", name: "Dune", price: 20, stock: 2 }]]);
  assert.throws(
    () => computeVerifiedOrder([{ bookId: "b1", quantity: 3 }], bookMap),
    (err) => err.statusCode === 409
  );
  const verified = computeVerifiedOrder([{ bookId: "b1", quantity: 2 }], bookMap);
  assert.equal(verified.subtotal, 40);

  const pctCoupon = {
    code: "WELCOME10",
    discountType: "percentage",
    value: 10,
    minOrderAmount: 0,
    active: true,
  };
  const evalOk = evaluateCoupon(pctCoupon, 40);
  assert.equal(evalOk.valid, true);
  assert.equal(evalOk.discountAmount, 4);

  const expired = evaluateCoupon(
    { ...pctCoupon, expiresAt: "2020-01-01T00:00:00.000Z" },
    40
  );
  assert.equal(expired.valid, false);

  const pricingUnder = computeOrderPricing({ subtotal: 40, discountAmount: 4 });
  assert.equal(pricingUnder.shippingCost, SHIPPING_FLAT_RATE);
  assert.equal(pricingUnder.taxAmount, 2.88);
  assert.equal(pricingUnder.totalAmount, Number((36 + SHIPPING_FLAT_RATE + 2.88).toFixed(2)));

  const pricingOver = computeOrderPricing({ subtotal: FREE_SHIPPING_THRESHOLD, discountAmount: 0 });
  assert.equal(pricingOver.shippingCost, 0);
  assert.equal(pricingOver.taxAmount, 4);
  assert.equal(pricingOver.totalAmount, 54);

  assert.equal(canCancelOrder({ status: "pending" }), true);
  assert.equal(canCancelOrder({ status: "shipped" }), false);
  assert.equal(canCancelOrder({ status: "delivered" }), false);
});

test("chatContext helpers format catalog with author/stock and no free labels", () => {
  const catalog = formatCatalogContext([
    { name: "Dune", author: "Frank Herbert", category: "Sci-Fi", price: 14.99, stock: 5 },
    { name: "1984", author: "George Orwell", category: "Dystopian", price: 10.99, stock: 0 },
  ]);
  assert.ok(catalog.includes("Dune by Frank Herbert [Sci-Fi] ($14.99)"));
  assert.ok(catalog.includes("[Out of stock]"));

  const orders = formatOrderContext([
    {
      _id: "507f1f77bcf86cd799439011",
      createdAt: "2026-12-01T10:00:00.000Z",
      status: "shipped",
      totalAmount: 14.99,
      books: [{ quantity: 1, book: { name: "Dune" } }],
    },
  ]);
  assert.ok(orders.includes("439011"));
  assert.ok(orders.includes("shipped"));

  const history = formatConversationHistory([
    { sender: "user", content: "Hi" },
    { sender: "bot", content: "Hello! How can I help?" },
  ]);
  assert.ok(history.includes("Customer: Hi"));

  const prompt = buildBookstoreContextPrompt({
    userMessage: "Where is my order?",
    history: [{ sender: "user", content: "I ordered Dune" }],
    catalogBooks: [{ name: "Dune", category: "Sci-Fi", price: 14.99 }],
    userOrders: [],
  });
  assert.ok(prompt.includes("physical print books"));
  assert.ok(prompt.includes("### Store Catalog"));
});

test("resolveAdminSeedConfig skips missing email, rejects invalid email, and normalizes valid config", () => {
  assert.equal(resolveAdminSeedConfig({}).action, "skip");
  assert.equal(resolveAdminSeedConfig({ ADMIN_EMAIL: "not-an-email" }).action, "invalid");

  assert.deepEqual(
    resolveAdminSeedConfig({
      ADMIN_EMAIL: "  Admin@BookWonder.com ",
      ADMIN_NAME: "  Site Owner  ",
      ADMIN_PASSWORD: "StrongPassword12!",
    }),
    {
      action: "seed",
      email: "admin@bookwonder.com",
      fullname: "Site Owner",
      password: "StrongPassword12!",
    }
  );
});

test("escapeRegex trims input and escapes regex metacharacters", () => {
  assert.equal(escapeRegex("  C++ (2nd ed.)? [v1.0]  "), "C\\+\\+ \\(2nd ed\\.\\)\\? \\[v1\\.0\\]");
  assert.equal(escapeRegex(null), "");
  assert.equal(escapeRegex(undefined), "");
});

test("buildBookQueryFilter builds multi-field search, category, price, and stock filters", () => {
  assert.deepEqual(buildBookQueryFilter({}), {});
  assert.deepEqual(buildBookQueryFilter({ category: "all", q: "   " }), {});

  assert.deepEqual(buildBookQueryFilter({ q: "978-0.*" }), {
    $or: [
      { name: { $regex: "978-0\\.\\*", $options: "i" } },
      { author: { $regex: "978-0\\.\\*", $options: "i" } },
      { isbn: { $regex: "978-0\\.\\*", $options: "i" } },
      { category: { $regex: "978-0\\.\\*", $options: "i" } },
      { title: { $regex: "978-0\\.\\*", $options: "i" } },
    ],
  });

  assert.deepEqual(buildBookQueryFilter({ category: "Sci-Fi" }), {
    category: { $regex: "^Sci-Fi$", $options: "i" },
  });

  assert.deepEqual(buildBookQueryFilter({ category: "ALL" }), {});

  assert.deepEqual(buildBookQueryFilter({ minPrice: "10", maxPrice: "25" }), {
    price: { $gte: 10, $lte: 25 },
  });

  assert.deepEqual(buildBookQueryFilter({ minPrice: "-5", maxPrice: "abc" }), {});

  assert.deepEqual(buildBookQueryFilter({ inStock: "true" }), {
    stock: { $gt: 0 },
  });
  assert.deepEqual(buildBookQueryFilter({ inStock: true }), {
    stock: { $gt: 0 },
  });
  assert.deepEqual(buildBookQueryFilter({ inStock: "false" }), {});

  assert.deepEqual(
    buildBookQueryFilter({
      q: "herbert",
      category: "Fiction",
      minPrice: 12,
      maxPrice: 20,
      inStock: "true",
    }),
    {
      $and: [
        {
          $or: [
            { name: { $regex: "herbert", $options: "i" } },
            { author: { $regex: "herbert", $options: "i" } },
            { isbn: { $regex: "herbert", $options: "i" } },
            { category: { $regex: "herbert", $options: "i" } },
            { title: { $regex: "herbert", $options: "i" } },
          ],
        },
        { category: { $regex: "^Fiction$", $options: "i" } },
        { price: { $gte: 12, $lte: 20 } },
        { stock: { $gt: 0 } },
      ],
    }
  );
});

test("buildBookSortStage returns expected sort orders for all modes", () => {
  assert.deepEqual(buildBookSortStage("price_asc"), { price: 1, _id: 1 });
  assert.deepEqual(buildBookSortStage("price_desc"), { price: -1, _id: 1 });
  assert.deepEqual(buildBookSortStage("rating"), { avgRating: -1, reviewCount: -1, _id: 1 });
  assert.deepEqual(buildBookSortStage("newest"), { createdAt: -1, _id: -1 });
  assert.deepEqual(buildBookSortStage("featured"), { createdAt: -1, _id: 1 });
  assert.deepEqual(buildBookSortStage(undefined), { createdAt: -1, _id: 1 });
});
