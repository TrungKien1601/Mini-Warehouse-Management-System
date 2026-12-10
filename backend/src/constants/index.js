const ROLES = Object.freeze({
  ADMIN: "ADMIN",
  STAFF: "STAFF",
});

const MOVEMENT_TYPES = Object.freeze({
  IN: "IN",
  OUT: "OUT",
  ADJUST: "ADJUST",
});

const PRODUCT_UNITS = Object.freeze(["pcs", "box", "kg", "set", "liter"]);

module.exports = {
  ROLES,
  MOVEMENT_TYPES,
  PRODUCT_UNITS,
};
