/**
 * Extracts a JWT from an Authorization Bearer header, or returns null.
 * @param {string | undefined} authHeader
 * @returns {string | null}
 */
export const extractBearerToken = (authHeader) => {
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
};
