const bcrypt = require("bcrypt");
const { env, validateEnv } = require("./src/config/env");
const { connectDb, disconnectDb } = require("./src/config/db");
const { ROLES, MOVEMENT_TYPES } = require("./src/constants");
const User = require("./src/models/User");
const Category = require("./src/models/Category");
const Supplier = require("./src/models/Supplier");
const Product = require("./src/models/Product");
const StockMovement = require("./src/models/StockMovement");

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function seed() {
  validateEnv();
  await connectDb(env.connectionString);

  await Promise.all([
    StockMovement.deleteMany({}),
    Product.deleteMany({}),
    Supplier.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  const [adminHash, staffHash] = await Promise.all([
    bcrypt.hash("Admin@123", 10),
    bcrypt.hash("Staff@123", 10),
  ]);

  const [admin, staff] = await User.insertMany([
    {
      name: "Kien Admin",
      email: "admin@wms.local",
      passwordHash: adminHash,
      role: ROLES.ADMIN,
      isActive: true,
    },
    {
      name: "Minh Staff",
      email: "staff@wms.local",
      passwordHash: staffHash,
      role: ROLES.STAFF,
      isActive: true,
    },
  ]);

  const categories = await Category.insertMany([
    { name: "Electronics", description: "Laptops, monitors, and peripherals" },
    { name: "Packaging", description: "Carton boxes, bubble wrap, and packing tape" },
    { name: "Office Supplies", description: "Printers, paper, and stationery" },
    { name: "Networking", description: "Routers, switches, and LAN cables" },
  ]);

  const suppliers = await Supplier.insertMany([
    {
      name: "Saigon Tech Distribution",
      phone: "0901234567",
      email: "sales@saigontech.vn",
      address: "District 1, Ho Chi Minh City",
    },
    {
      name: "VietPack Logistics Supply",
      phone: "0907654321",
      email: "contact@vietpack.vn",
      address: "Binh Duong Industrial Park",
    },
    {
      name: "Hanoi Network Corp",
      phone: "0912345678",
      email: "orders@hanoinet.vn",
      address: "Cau Giay, Hanoi",
    },
  ]);

  const productsSeed = [
    {
      sku: "ELEC-LOGI-01",
      name: "Logitech MX Master 3S Mouse",
      categoryId: categories[0]._id,
      supplierId: suppliers[0]._id,
      unit: "pcs",
      costPrice: 1850000,
      sellingPrice: 2390000,
      quantity: 28,
      minStock: 10,
      description: "Wireless ergonomic mouse for office workstations",
    },
    {
      sku: "ELEC-DELL-24",
      name: "Dell 24-inch IPS Monitor P2422H",
      categoryId: categories[0]._id,
      supplierId: suppliers[0]._id,
      unit: "pcs",
      costPrice: 3600000,
      sellingPrice: 4490000,
      quantity: 4,
      minStock: 6,
      description: "Full HD IPS USB-C business display",
    },
    {
      sku: "ELEC-KEY-K2",
      name: "Keychron K2 Mechanical Keyboard",
      categoryId: categories[0]._id,
      supplierId: suppliers[0]._id,
      unit: "pcs",
      costPrice: 1450000,
      sellingPrice: 1890000,
      quantity: 14,
      minStock: 5,
      description: "75% compact wireless mechanical keyboard",
    },
    {
      sku: "PACK-BOX-M",
      name: "Corrugated Carton Box 40x30x20cm",
      categoryId: categories[1]._id,
      supplierId: suppliers[1]._id,
      unit: "pcs",
      costPrice: 12000,
      sellingPrice: 18000,
      quantity: 160,
      minStock: 50,
      description: "3-layer kraft shipping box medium size",
    },
    {
      sku: "PACK-TAPE-48",
      name: "Clear Packing Tape 48mm (6 Rolls/Box)",
      categoryId: categories[1]._id,
      supplierId: suppliers[1]._id,
      unit: "box",
      costPrice: 75000,
      sellingPrice: 105000,
      quantity: 8,
      minStock: 12,
      description: "Heavy-duty adhesive tape for carton sealing",
    },
    {
      sku: "OFF-A4-70G",
      name: "Double A A4 Printing Paper 70gsm",
      categoryId: categories[2]._id,
      supplierId: suppliers[1]._id,
      unit: "box",
      costPrice: 320000,
      sellingPrice: 410000,
      quantity: 35,
      minStock: 10,
      description: "5 reams per box, 500 sheets per ream",
    },
    {
      sku: "NET-TP-AX55",
      name: "TP-Link Archer AX55 Wi-Fi 6 Router",
      categoryId: categories[3]._id,
      supplierId: suppliers[2]._id,
      unit: "pcs",
      costPrice: 1350000,
      sellingPrice: 1790000,
      quantity: 3,
      minStock: 5,
      description: "Dual-band gigabit Wi-Fi 6 router",
    },
    {
      sku: "NET-CAT6-305",
      name: "Cat6 UTP Network Cable 305m Roll",
      categoryId: categories[3]._id,
      supplierId: suppliers[2]._id,
      unit: "box",
      costPrice: 2100000,
      sellingPrice: 2650000,
      quantity: 0,
      minStock: 3,
      description: "Pure copper 23AWG indoor LAN cable",
    },
  ];

  const createdProducts = await Product.insertMany(
    productsSeed.map((p) => ({ ...p, createdBy: admin._id }))
  );

  const movements = [
    {
      productId: createdProducts[0]._id,
      type: MOVEMENT_TYPES.IN,
      quantity: 35,
      beforeQty: 0,
      afterQty: 35,
      referenceCode: "STK-IN-SEED-001",
      note: "Initial purchase order PO-2026-01",
      performedBy: admin._id,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(5),
    },
    {
      productId: createdProducts[0]._id,
      type: MOVEMENT_TYPES.OUT,
      quantity: 7,
      beforeQty: 35,
      afterQty: 28,
      referenceCode: "STK-OUT-SEED-002",
      note: "Dispatched to Sales team",
      performedBy: staff._id,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
    {
      productId: createdProducts[1]._id,
      type: MOVEMENT_TYPES.IN,
      quantity: 10,
      beforeQty: 0,
      afterQty: 10,
      referenceCode: "STK-IN-SEED-003",
      note: "Initial monitor batch",
      performedBy: admin._id,
      createdAt: daysAgo(4),
      updatedAt: daysAgo(4),
    },
    {
      productId: createdProducts[1]._id,
      type: MOVEMENT_TYPES.OUT,
      quantity: 6,
      beforeQty: 10,
      afterQty: 4,
      referenceCode: "STK-OUT-SEED-004",
      note: "Delivered for onboarding batch",
      performedBy: staff._id,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      productId: createdProducts[3]._id,
      type: MOVEMENT_TYPES.IN,
      quantity: 200,
      beforeQty: 0,
      afterQty: 200,
      referenceCode: "STK-IN-SEED-005",
      note: "Monthly carton restock",
      performedBy: staff._id,
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
    },
    {
      productId: createdProducts[3]._id,
      type: MOVEMENT_TYPES.OUT,
      quantity: 40,
      beforeQty: 200,
      afterQty: 160,
      referenceCode: "STK-OUT-SEED-006",
      note: "Order fulfillment batch #42",
      performedBy: staff._id,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      productId: createdProducts[5]._id,
      type: MOVEMENT_TYPES.IN,
      quantity: 40,
      beforeQty: 0,
      afterQty: 40,
      referenceCode: "STK-IN-SEED-007",
      note: "Office supplies restock",
      performedBy: admin._id,
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
    },
    {
      productId: createdProducts[5]._id,
      type: MOVEMENT_TYPES.OUT,
      quantity: 5,
      beforeQty: 40,
      afterQty: 35,
      referenceCode: "STK-OUT-SEED-008",
      note: "Issued to HR department",
      performedBy: staff._id,
      createdAt: daysAgo(0),
      updatedAt: daysAgo(0),
    },
  ];

  await StockMovement.insertMany(movements);

  console.log("Seed completed successfully!");
  console.log("Demo Admin: admin@wms.local / Admin@123");
  console.log("Demo Staff: staff@wms.local / Staff@123");
  await disconnectDb();
}

seed().catch(async (err) => {
  console.error("Seed failed:", err);
  await disconnectDb();
  process.exit(1);
});
