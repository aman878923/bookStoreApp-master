export const FALLBACK_BOOK_COVER =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600">' +
      '<rect width="400" height="600" fill="#2A241E"/>' +
      '<rect x="24" y="24" width="352" height="552" fill="none" stroke="#B44A2D" stroke-width="1.5" stroke-opacity="0.7"/>' +
      '<rect x="34" y="34" width="332" height="532" fill="none" stroke="#E5DFD4" stroke-width="0.75" stroke-opacity="0.35"/>' +
      '<text x="200" y="285" fill="#F4EFE8" font-family="Georgia,serif" font-size="30" font-weight="600" text-anchor="middle">bookWonder.</text>' +
      '<text x="200" y="325" fill="#A8A29E" font-family="system-ui,sans-serif" font-size="13" letter-spacing="2" text-anchor="middle">COVER UNAVAILABLE</text>' +
      "</svg>"
  );

export const handleBookImageError = (event) => {
  if (event.currentTarget.dataset.fallbackApplied) return;
  event.currentTarget.dataset.fallbackApplied = "true";
  event.currentTarget.src = FALLBACK_BOOK_COVER;
};
