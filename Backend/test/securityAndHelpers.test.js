import test from "node:test";
import assert from "node:assert/strict";

import { escapeHtml } from "../utils/sanitize.js";
import { getWelcomeEmailTemplate } from "../utils/emailTemplates.js";
import { extractBearerToken } from "../utils/authHeader.js";
import { parsePagination } from "../utils/pagination.js";
import { computeVerifiedOrder } from "../utils/orderPricing.js";

test("escapeHtml escapes HTML special characters and handles nullish values", () => {
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(
    escapeHtml('<script>alert("xss" & \'1\')</script>'),
    "&lt;script&gt;alert(&quot;xss&quot; &amp; &#39;1&#39;)&lt;/script&gt;"
  );
});

test("getWelcomeEmailTemplate escapes username and links to /course", () => {
  process.env.FRONTEND_URL = "https://bookstore.example";
  const html = getWelcomeEmailTemplate('<img src=x onerror="alert(1)">');
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;"));
  assert.ok(html.includes("https://bookstore.example/course"));
});

test("extractBearerToken enforces Bearer prefix and non-empty token", () => {
  assert.equal(extractBearerToken(undefined), null);
  assert.equal(extractBearerToken("Basic abc123"), null);
  assert.equal(extractBearerToken("Bearer    "), null);
  assert.equal(extractBearerToken("Bearer my.jwt.token"), "my.jwt.token");
});

test("parsePagination returns null when omitted and clamps page/limit bounds", () => {
  assert.equal(parsePagination({}), null);
  assert.deepEqual(parsePagination({ page: "0", limit: "500" }), {
    page: 1,
    limit: 100,
    skip: 0,
  });
  assert.deepEqual(parsePagination({ page: "3", limit: "15" }), {
    page: 3,
    limit: 15,
    skip: 30,
  });
});

test("computeVerifiedOrder uses catalog prices and rejects missing or invalid books", () => {
  const bookMap = new Map([
    ["b1", { _id: "b1", price: 12.99 }],
    ["b2", { _id: "b2", price: 5.5 }],
  ]);

  const result = computeVerifiedOrder(
    [
      { bookId: "b1", quantity: 2 },
      { bookId: "b2", quantity: 1 },
    ],
    bookMap
  );

  assert.equal(result.totalAmount, 31.48);
  assert.deepEqual(result.verifiedBooks, [
    { book: "b1", quantity: 2, price: 12.99 },
    { book: "b2", quantity: 1, price: 5.5 },
  ]);

  assert.throws(
    () => computeVerifiedOrder([{ bookId: "missing", quantity: 1 }], bookMap),
    (err) => err.statusCode === 404
  );

  const badPriceMap = new Map([["b3", { _id: "b3", price: -5 }]]);
  assert.throws(
    () => computeVerifiedOrder([{ bookId: "b3", quantity: 1 }], badPriceMap),
    (err) => err.statusCode === 400
  );
});
