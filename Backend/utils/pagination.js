/**
 * Parses optional `page` and `limit` query parameters for paginated endpoints.
 * Returns null when pagination parameters are omitted.
 * @param {Record<string, unknown>} query
 * @returns {{ page: number, limit: number, skip: number } | null}
 */
export const parsePagination = (query = {}) => {
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  if (!hasPagination) return null;

  const page = Math.max(1, parseInt(String(query.page ?? ""), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(query.limit ?? ""), 10) || 20));
  return { page, limit, skip: (page - 1) * limit };
};
