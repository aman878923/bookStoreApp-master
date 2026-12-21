export const FALLBACK_BOOK_COVER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">' +
      '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#ec4899"/><stop offset="100%" stop-color="#6366f1"/>' +
      '</linearGradient></defs>' +
      '<rect width="400" height="600" rx="18" fill="url(#bg)"/>' +
      '<rect x="28" y="28" width="344" height="544" rx="12" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="2"/>' +
      '<text x="200" y="290" fill="#ffffff" font-family="sans-serif" font-size="28" font-weight="bold" text-anchor="middle">bookWonder</text>' +
      '<text x="200" y="330" fill="rgba(255,255,255,0.85)" font-family="sans-serif" font-size="16" text-anchor="middle">Cover unavailable</text>' +
      "</svg>"
  );

export const handleBookImageError = (event) => {
  if (event.currentTarget.dataset.fallbackApplied) return;
  event.currentTarget.dataset.fallbackApplied = "true";
  event.currentTarget.src = FALLBACK_BOOK_COVER;
};
