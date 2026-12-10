const bcrypt = require("bcrypt");
const request = require("supertest");
const createApp = require("../src/app");
const User = require("../src/models/User");
const Category = require("../src/models/Category");
const Supplier = require("../src/models/Supplier");
const Product = require("../src/models/Product");
const { ROLES } = require("../src/constants");

const app = createApp();

async function createUserAndLogin({
  name = "Test User",
  email,
  password = "Password@123",
  role = ROLES.STAFF,
  isActive = true,
}) {
  const passwordHash = await bcrypt.hash(password, 6);
  const user = await User.create({ name, email, passwordHash, role, isActive });

  if (!isActive) {
    return { user, token: null };
  }

  const res = await request(app)
    .post("/api/v1/auth/login")
    .send({ email, password });

  return {
    user,
    token: res.body.data.accessToken,
  };
}

async function seedBasicCatalog(adminUserId) {
  const category = await Category.create({
    name: "Electronics",
    description: "Tech gadgets",
  });
  const supplier = await Supplier.create({
    name: "Default Supplier",
    email: "supplier@test.local",
  });
  const product = await Product.create({
    sku: "SKU-TEST-001",
    name: "Wireless Scanner",
    categoryId: category._id,
    supplierId: supplier._id,
    unit: "pcs",
    costPrice: 100,
    sellingPrice: 150,
    quantity: 10,
    minStock: 5,
    createdBy: adminUserId,
  });

  return { category, supplier, product };
}

module.exports = {
  app,
  createUserAndLogin,
  seedBasicCatalog,
};
