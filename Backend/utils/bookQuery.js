export const escapeRegex = (value) =>
  String(value ?? "").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const buildBookQueryFilter = (query = {}) => {
  const conditions = [];

  if (typeof query.q === "string" && query.q.trim()) {
    const escaped = escapeRegex(query.q);
    conditions.push({
      $or: [
        { name: { $regex: escaped, $options: "i" } },
        { author: { $regex: escaped, $options: "i" } },
        { isbn: { $regex: escaped, $options: "i" } },
        { category: { $regex: escaped, $options: "i" } },
        { title: { $regex: escaped, $options: "i" } },
      ],
    });
  }

  if (
    typeof query.category === "string" &&
    query.category.trim() &&
    query.category.trim().toLowerCase() !== "all"
  ) {
    conditions.push({
      category: { $regex: `^${escapeRegex(query.category)}$`, $options: "i" },
    });
  }

  const priceFilter = {};
  if (query.minPrice !== undefined && query.minPrice !== "") {
    const minPrice = Number(query.minPrice);
    if (Number.isFinite(minPrice) && minPrice >= 0) {
      priceFilter.$gte = minPrice;
    }
  }
  if (query.maxPrice !== undefined && query.maxPrice !== "") {
    const maxPrice = Number(query.maxPrice);
    if (Number.isFinite(maxPrice) && maxPrice >= 0) {
      priceFilter.$lte = maxPrice;
    }
  }
  if (Object.keys(priceFilter).length > 0) {
    conditions.push({ price: priceFilter });
  }

  if (query.inStock === "true" || query.inStock === true) {
    conditions.push({ stock: { $gt: 0 } });
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
};

export const buildBookSortStage = (sort) => {
  switch (sort) {
    case "price_asc":
      return { price: 1, _id: 1 };
    case "price_desc":
      return { price: -1, _id: 1 };
    case "rating":
      return { avgRating: -1, reviewCount: -1, _id: 1 };
    case "newest":
      return { createdAt: -1, _id: -1 };
    default:
      return { createdAt: -1, _id: 1 };
  }
};
