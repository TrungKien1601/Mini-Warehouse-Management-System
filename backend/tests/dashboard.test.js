const request = require("supertest");
const { ROLES } = require("../src/constants");
const { app, createUserAndLogin, seedBasicCatalog } = require("./helpers");

describe("Dashboard Analytics API", () => {
  test("returns aggregated KPIs, low-stock alerts, and 7-day movement series", async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { product } = await seedBasicCatalog(admin._id); // qty 10, cost 100

    await request(app)
      .post("/api/v1/stock/out")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        productId: product._id.toString(),
        quantity: 6,
        note: "Trigger low stock",
      }); // remaining = 4 <= minStock (5)

    const res = await request(app)
      .get("/api/v1/dashboard/summary")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.kpis.totalSkus).toBe(1);
    expect(res.body.data.kpis.totalUnits).toBe(4);
    expect(res.body.data.kpis.totalCostValue).toBe(400);
    expect(res.body.data.kpis.lowStockCount).toBe(1);
    expect(res.body.data.lowStockProducts).toHaveLength(1);
    expect(res.body.data.dailyMovements).toHaveLength(7);
  });
});
