import test from "node:test";
import assert from "node:assert/strict";

import {
  ALLOWED_ORDER_STATUSES,
  isValidOrderStatus,
  isSafeBookImageUrl,
  validateBookInput,
  resolveAdminSeedConfig,
} from "../utils/validation.js";
import {
  formatCatalogContext,
  formatOrderContext,
  formatConversationHistory,
  buildBookstoreContextPrompt,
} from "../utils/chatContext.js";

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

test("validateBookInput validates full create and partial update payloads", () => {
  const validCreate = validateBookInput({
    name: "  Dune  ",
    title: "Epic sci-fi classic",
    category: "Science Fiction",
    price: "14.99",
    image: "https://example.com/dune.jpg",
  });
  assert.equal(validCreate.valid, true);
  assert.deepEqual(validCreate.data, {
    name: "Dune",
    title: "Epic sci-fi classic",
    category: "Science Fiction",
    price: 14.99,
    image: "https://example.com/dune.jpg",
  });

  const badCreate = validateBookInput({
    name: "A",
    title: "",
    category: "",
    price: -1,
    image: "javascript:void(0)",
  });
  assert.equal(badCreate.valid, false);
  assert.equal(badCreate.errors.length, 5);

  const validPartial = validateBookInput({ price: 0 }, { partial: true });
  assert.equal(validPartial.valid, true);
  assert.deepEqual(validPartial.data, { price: 0 });
});

test("chatContext helpers format catalog, orders, history, and combined prompt", () => {
  const catalog = formatCatalogContext([
    { name: "Dune", category: "Sci-Fi", price: 14.99, title: "Desert planet saga" },
    { name: "JS Basics", category: "Free", price: 0, title: "Learn JavaScript" },
  ]);
  assert.ok(catalog.includes("Dune [Sci-Fi] ($14.99)"));
  assert.ok(catalog.includes("JS Basics [Free] (Free)"));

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
  assert.ok(orders.includes("Dune x1"));

  const history = formatConversationHistory([
    { sender: "user", content: "Hi" },
    { sender: "bot", content: "Hello! How can I help?" },
  ]);
  assert.ok(history.includes("Customer: Hi"));
  assert.ok(history.includes("Assistant: Hello! How can I help?"));

  const prompt = buildBookstoreContextPrompt({
    userMessage: "Where is my order?",
    history: [{ sender: "user", content: "I ordered Dune" }],
    catalogBooks: [{ name: "Dune", category: "Sci-Fi", price: 14.99 }],
    userOrders: [
      {
        _id: "507f1f77bcf86cd799439011",
        status: "shipped",
        totalAmount: 14.99,
        books: [{ quantity: 1, book: { name: "Dune" } }],
      },
    ],
  });
  assert.ok(prompt.includes("### Store Catalog"));
  assert.ok(prompt.includes("### Customer Recent Orders"));
  assert.ok(prompt.includes("### Conversation History"));
  assert.ok(prompt.includes("Customer: Where is my order?"));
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

  assert.deepEqual(
    resolveAdminSeedConfig({ ADMIN_EMAIL: "owner@bookwonder.com" }),
    {
      action: "seed",
      email: "owner@bookwonder.com",
      fullname: "Store Admin",
      password: null,
    }
  );
});

