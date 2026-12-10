/**
 * Escape special regex characters so user search strings cannot cause ReDoS or syntax errors.
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildPaginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

module.exports = {
  escapeRegex,
  buildPaginationMeta,
};
