export const ALLOWED_ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const ORDER_STATUS_SET = new Set(ALLOWED_ORDER_STATUSES);

export const isValidOrderStatus = (status) =>
  typeof status === "string" && ORDER_STATUS_SET.has(status);

export const isSafeBookImageUrl = (value) => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

export const validateBookInput = (payload, { partial = false } = {}) => {
  const errors = [];
  const data = {};

  if (!payload || typeof payload !== "object") {
    return { valid: false, errors: ["Book payload is required"], data: {} };
  }

  if (!partial || payload.name !== undefined) {
    if (typeof payload.name !== "string" || payload.name.trim().length < 2) {
      errors.push("Book name must be at least 2 characters");
    } else {
      data.name = payload.name.trim();
    }
  }

  if (!partial || payload.title !== undefined) {
    if (typeof payload.title !== "string" || !payload.title.trim()) {
      errors.push("Book description/title is required");
    } else {
      data.title = payload.title.trim();
    }
  }

  if (!partial || payload.category !== undefined) {
    if (typeof payload.category !== "string" || !payload.category.trim()) {
      errors.push("Category is required");
    } else {
      data.category = payload.category.trim();
    }
  }

  if (!partial || payload.price !== undefined) {
    const parsedPrice = Number(payload.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errors.push("Price must be a non-negative number");
    } else {
      data.price = Number(parsedPrice.toFixed(2));
    }
  }

  if (!partial || payload.image !== undefined) {
    const trimmedImage = String(payload.image ?? "").trim();
    if (!trimmedImage) {
      if (!partial) {
        errors.push("Cover image URL is required");
      }
    } else if (!isSafeBookImageUrl(trimmedImage)) {
      errors.push("Cover image must be a valid http or https URL");
    } else {
      data.image = trimmedImage;
    }
  }

  return { valid: errors.length === 0, errors, data };
};

export const resolveAdminSeedConfig = (env = {}) => {
  const rawEmail = typeof env.ADMIN_EMAIL === "string" ? env.ADMIN_EMAIL.trim().toLowerCase() : "";
  if (!rawEmail) {
    return { action: "skip", reason: "ADMIN_EMAIL not configured" };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(rawEmail)) {
    return { action: "invalid", reason: "ADMIN_EMAIL is not a valid email address" };
  }

  const fullname =
    typeof env.ADMIN_NAME === "string" && env.ADMIN_NAME.trim()
      ? env.ADMIN_NAME.trim()
      : "Store Admin";
  const password = typeof env.ADMIN_PASSWORD === "string" ? env.ADMIN_PASSWORD : "";

  return {
    action: "seed",
    email: rawEmail,
    fullname,
    password: password || null,
  };
};

