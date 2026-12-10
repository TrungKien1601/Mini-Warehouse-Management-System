const request = require("supertest");
const { ROLES } = require("../src/constants");
const Product = require("../src/models/Product");
const { app, createUserAndLogin, seedBasicCatalog } = require("./helpers");

describe("Stock In / Out & Concurrency Safety", () => {
  test("records stock-in and stock-out with accurate before/after audit log", async () => {
    const { user: admin } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { token: staffToken } = await createUserAndLogin({
      email: "staff@test.local",
      role: ROLES.STAFF,
    });
    const { product } = await seedBasicCatalog(admin._id); // initial quantity = 10

    const inRes = await request(app)
      .post("/api/v1/stock/in")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({
        productId: product._id.toString(),
        quantity: 5,
        note: "Supplier delivery",
      });

    expect(inRes.status).toBe(201);
    expect(inRes.body.data.product.quantity).toBe(15);
    expect(inRes.body.data.movement.beforeQty).toBe(10);
    expect(inRes.body.data.movement.afterQty).toBe(15);

    const outRes = await request(app)
      .post("/api/v1/stock/out")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({
        productId: product._id.toString(),
        quantity: 4,
        note: "Order #101",
      });

    expect(outRes.status).toBe(201);
    expect(outRes.body.data.product.quantity).toBe(11);
    expect(outRes.body.data.movement.beforeQty).toBe(15);
    expect(outRes.body.data.movement.afterQty).toBe(11);

    const csvRes = await request(app)
      .get("/api/v1/stock/movements/export?type=OUT")
      .set("Authorization", `Bearer ${staffToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("Order #101");
  });

  test("rejects stock-out exceeding available quantity", async () => {
    const { user: admin } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { token: staffToken } = await createUserAndLogin({
      email: "staff@test.local",
      role: ROLES.STAFF,
    });
    const { product } = await seedBasicCatalog(admin._id); // quantity = 10

    const res = await request(app)
      .post("/api/v1/stock/out")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({
        productId: product._id.toString(),
        quantity: 11,
        note: "Should fail",
      });

    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe("INSUFFICIENT_STOCK");

    const fresh = await Product.findById(product._id);
    expect(fresh.quantity).toBe(10);
  });

  test("prevents negative stock under concurrent stock-out requests", async () => {
    const { user: admin } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { token: staffToken } = await createUserAndLogin({
      email: "staff@test.local",
      role: ROLES.STAFF,
    });
    const { product } = await seedBasicCatalog(admin._id);

    await Product.findByIdAndUpdate(product._id, { quantity: 5 });

    const [resA, resB] = await Promise.all([
      request(app)
        .post("/api/v1/stock/out")
        .set("Authorization", `Bearer ${staffToken}`)
        .send({ productId: product._id.toString(), quantity: 3, note: "Concurrent A" }),
      request(app)
        .post("/api/v1/stock/out")
        .set("Authorization", `Bearer ${staffToken}`)
        .send({ productId: product._id.toString(), quantity: 3, note: "Concurrent B" }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([201, 400]);

    const finalProduct = await Product.findById(product._id);
    expect(finalProduct.quantity).toBe(2);
  });

  test("ADMIN performs stocktake adjustment while STAFF is forbidden", async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { token: staffToken } = await createUserAndLogin({
      email: "staff@test.local",
      role: ROLES.STAFF,
    });
    const { product } = await seedBasicCatalog(admin._id); // quantity = 10

    const staffRes = await request(app)
      .post("/api/v1/stock/adjust")
      .set("Authorization", `Bearer ${staffToken}`)
      .send({
        productId: product._id.toString(),
        countedQuantity: 7,
        note: "Cycle count variance",
      });
    expect(staffRes.status).toBe(403);

    const noChangeRes = await request(app)
      .post("/api/v1/stock/adjust")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        productId: product._id.toString(),
        countedQuantity: 10,
        note: "Matches system count",
      });
    expect(noChangeRes.status).toBe(400);

    const adjustRes = await request(app)
      .post("/api/v1/stock/adjust")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        productId: product._id.toString(),
        countedQuantity: 7,
        note: "Physical stocktake damaged 3 units",
      });

    expect(adjustRes.status).toBe(201);
    expect(adjustRes.body.data.product.quantity).toBe(7);
    expect(adjustRes.body.data.movement.type).toBe("ADJUST");
    expect(adjustRes.body.data.movement.beforeQty).toBe(10);
    expect(adjustRes.body.data.movement.afterQty).toBe(7);
    expect(adjustRes.body.data.movement.quantity).toBe(3);
  });
});
