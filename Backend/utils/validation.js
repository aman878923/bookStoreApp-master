export const ALLOWED_ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const ORDER_STATUS_SET = new Set(ALLOWED_ORDER_STATUSES);
const DISALLOWED_CATEGORIES = new Set(["free", "ebook", "e-book", "ebooks", "e-books"]);
const REQUIRED_ADDRESS_FIELDS = ["street", "city", "state", "zipCode", "country"];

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

  if (!partial || payload.author !== undefined) {
    if (payload.author !== undefined) {
      const trimmedAuthor = String(payload.author ?? "").trim();
      data.author = trimmedAuthor || "Unknown Author";
    } else if (!partial) {
      data.author = "Unknown Author";
    }
  }

  if (!partial || payload.title !== undefined) {
    if (typeof payload.title !== "string" || !payload.title.trim()) {
      errors.push("Book summary/title is required");
    } else {
      data.title = payload.title.trim();
    }
  }

  if (payload.description !== undefined) {
    data.description = String(payload.description ?? "").trim();
  }

  if (!partial || payload.category !== undefined) {
    const trimmedCategory = typeof payload.category === "string" ? payload.category.trim() : "";
    if (!trimmedCategory) {
      errors.push("Category is required");
    } else if (DISALLOWED_CATEGORIES.has(trimmedCategory.toLowerCase())) {
      errors.push("Free or e-book categories are not supported");
    } else {
      data.category = trimmedCategory;
    }
  }

  if (!partial || payload.price !== undefined) {
    const parsedPrice = Number(payload.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      errors.push("Price must be greater than $0.00");
    } else {
      data.price = Number(parsedPrice.toFixed(2));
    }
  }

  if (!partial || payload.stock !== undefined) {
    if (payload.stock === undefined && !partial) {
      data.stock = 25;
    } else {
      const parsedStock = Number(payload.stock);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        errors.push("Stock must be a non-negative integer");
      } else {
        data.stock = parsedStock;
      }
    }
  }

  if (payload.isbn !== undefined) {
    data.isbn = String(payload.isbn ?? "").trim();
  }

  if (payload.publisher !== undefined) {
    data.publisher = String(payload.publisher ?? "").trim();
  }

  if (payload.pages !== undefined) {
    if (payload.pages === "" || payload.pages === null) {
      data.pages = null;
    } else {
      const parsedPages = Number(payload.pages);
      if (!Number.isInteger(parsedPages) || parsedPages < 1) {
        errors.push("Pages must be a positive integer");
      } else {
        data.pages = parsedPages;
      }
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

export const validateAddressInput = (payload) => {
  if (!payload || typeof payload !== "object") {
    return { valid: false, error: "Complete shipping address is required", data: null };
  }

  for (const field of REQUIRED_ADDRESS_FIELDS) {
    if (typeof payload[field] !== "string" || !payload[field].trim()) {
      return {
        valid: false,
        error: `Shipping address field '${field}' is required`,
        data: null,
      };
    }
  }

  return {
    valid: true,
    error: null,
    data: {
      label: typeof payload.label === "string" && payload.label.trim()
        ? payload.label.trim()
        : "Home",
      street: payload.street.trim(),
      city: payload.city.trim(),
      state: payload.state.trim(),
      zipCode: payload.zipCode.trim(),
      country: payload.country.trim(),
      isDefault: Boolean(payload.isDefault),
    },
  };
};

export const validateNotificationPreferences = (payload) => {
  if (!payload || typeof payload !== "object") {
    return { valid: false, error: "Preferences payload is required", data: null };
  }

  const data = {};
  for (const key of ["emailNotifications", "orderUpdates", "newsletter"]) {
    if (payload[key] !== undefined) {
      data[key] = Boolean(payload[key]);
    }
  }

  if (Object.keys(data).length === 0) {
    return { valid: false, error: "No notification preferences provided", data: null };
  }

  return { valid: true, error: null, data };
};

export const resolveAdminSeedConfig = (env = {}) => {
  const rawEmail =
    typeof env.ADMIN_EMAIL === "string" ? env.ADMIN_EMAIL.trim().toLowerCase() : "";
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
