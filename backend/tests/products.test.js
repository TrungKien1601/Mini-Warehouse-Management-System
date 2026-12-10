const request = require("supertest");
const { ROLES } = require("../src/constants");
const StockMovement = require("../src/models/StockMovement");
const { app, createUserAndLogin, seedBasicCatalog } = require("./helpers");

describe("Products, Categories & Inventory Rules", () => {
  test("ADMIN creates product with initial stock and records initial StockMovement", async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { category, supplier } = await seedBasicCatalog(admin._id);

    const res = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: "new-sku-01",
        name: "Barcode Printer",
        categoryId: category._id.toString(),
        supplierId: supplier._id.toString(),
        unit: "pcs",
        costPrice: 500,
        sellingPrice: 750,
        quantity: 12,
        minStock: 3,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.sku).toBe("NEW-SKU-01");
    expect(res.body.data.quantity).toBe(12);

    const movements = await StockMovement.find({ productId: res.body.data._id });
    expect(movements).toHaveLength(1);
    expect(movements[0].type).toBe("IN");
    expect(movements[0].beforeQty).toBe(0);
    expect(movements[0].afterQty).toBe(12);
  });

  test("rejects duplicate SKU with 409 and prevents STAFF from mutating products", async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { token: staffToken } = await createUserAndLogin({
      email: "staff@test.local",
      role: ROLES.STAFF,
    });
    const { category, product } = await seedBasicCatalog(admin._id);

    const dupRes = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: product.sku,
        name: "Duplicate",
        categoryId: category._id.toString(),
        costPrice: 10,
        sellingPrice: 20,
      });
    expect(dupRes.status).toBe(409);

    const staffRes = await request(app)
      .delete(`/api/v1/products/${product._id}`)
      .set("Authorization", `Bearer ${staffToken}`);
    expect(staffRes.status).toBe(403);
  });

  test("ignores direct quantity tampering during product update", async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { product } = await seedBasicCatalog(admin._id);

    const res = await request(app)
      .put(`/api/v1/products/${product._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Updated Scanner",
        quantity: 9999,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Updated Scanner");
    expect(res.body.data.quantity).toBe(10);
  });

  test("supports pagination, search, lowStock filter, and blocks deleting category in use", async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { category, product } = await seedBasicCatalog(admin._id);

    const catDelBlocked = await request(app)
      .delete(`/api/v1/categories/${category._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(catDelBlocked.status).toBe(409);

    await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        sku: "LOW-SKU-02",
        name: "Thermal Label Roll",
        categoryId: category._id.toString(),
        costPrice: 20,
        sellingPrice: 35,
        quantity: 2,
        minStock: 10,
      });

    const lowRes = await request(app)
      .get("/api/v1/products?lowStock=true&page=1&limit=10")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(lowRes.status).toBe(200);
    expect(lowRes.body.data).toHaveLength(1);
    expect(lowRes.body.data[0].sku).toBe("LOW-SKU-02");

    const softDel = await request(app)
      .delete(`/api/v1/products/${product._id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(softDel.status).toBe(200);

    const searchDeleted = await request(app)
      .get(`/api/v1/products?search=${product.sku}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(searchDeleted.body.data).toHaveLength(0);
  });

  test("ADMIN bulk imports products from CSV with row-level error reporting", async () => {
    const { user: admin, token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });
    const { token: staffToken } = await createUserAndLogin({
      email: "staff@test.local",
      role: ROLES.STAFF,
    });
    await seedBasicCatalog(admin._id);

    const templateRes = await request(app)
      .get("/api/v1/products/import-template")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(templateRes.status).toBe(200);
    expect(templateRes.text).toContain("sku,name,categoryName");

    const csvContent = [
      "sku,name,categoryName,supplierName,unit,costPrice,sellingPrice,quantity,minStock,description",
      'CSV-SKU-01,"USB-C Docking Station",Electronics,"Saigon Tech",pcs,500,750,8,3,"Docking hub"',
      'SKU-TEST-001,"Duplicate Existing SKU",Electronics,,pcs,100,150,2,1,"Should skip"',
      'X,"Bad Negative Price",Electronics,,pcs,-10,50,1,1,"Invalid row"',
    ].join("\n");

    const staffRes = await request(app)
      .post("/api/v1/products/import-csv")
      .set("Authorization", `Bearer ${staffToken}`)
      .attach("file", Buffer.from(csvContent), "products.csv");
    expect(staffRes.status).toBe(403);

    const importRes = await request(app)
      .post("/api/v1/products/import-csv")
      .set("Authorization", `Bearer ${adminToken}`)
      .attach("file", Buffer.from(csvContent), "products.csv");

    expect(importRes.status).toBe(201);
    expect(importRes.body.data.importedCount).toBe(1);
    expect(importRes.body.data.failedCount).toBe(2);
    expect(importRes.body.data.importedSkus).toEqual(["CSV-SKU-01"]);

    const movements = await StockMovement.find({ note: "Imported via bulk CSV" });
    expect(movements).toHaveLength(1);
    expect(movements[0].afterQty).toBe(8);
  });
});
