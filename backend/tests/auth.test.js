const request = require("supertest");
const { ROLES } = require("../src/constants");
const { app, createUserAndLogin } = require("./helpers");

describe("Auth & RBAC API", () => {
  test("login succeeds with valid credentials and never exposes passwordHash", async () => {
    await createUserAndLogin({
      name: "Admin",
      email: "admin@test.local",
      password: "Password@123",
      role: ROLES.ADMIN,
    });

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "admin@test.local", password: "Password@123" });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.email).toBe("admin@test.local");
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test("login rejects invalid credentials with 401", async () => {
    await createUserAndLogin({
      email: "staff@test.local",
      password: "Password@123",
      role: ROLES.STAFF,
    });

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "staff@test.local", password: "WrongPassword" });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("requires Bearer token on protected routes", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });

  test("restricts user management strictly to ADMIN role", async () => {
    const { token: staffToken } = await createUserAndLogin({
      email: "staff@test.local",
      role: ROLES.STAFF,
    });
    const { token: adminToken } = await createUserAndLogin({
      email: "admin@test.local",
      role: ROLES.ADMIN,
    });

    const forbiddenRes = await request(app)
      .get("/api/v1/users")
      .set("Authorization", `Bearer ${staffToken}`);
    expect(forbiddenRes.status).toBe(403);

    const createRes = await request(app)
      .post("/api/v1/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "New Staff",
        email: "newstaff@test.local",
        password: "Password@123",
        role: ROLES.STAFF,
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.passwordHash).toBeUndefined();

    const deactivateRes = await request(app)
      .patch(`/api/v1/users/${createRes.body.data._id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.data.isActive).toBe(false);

    const loginDisabled = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "newstaff@test.local", password: "Password@123" });
    expect(loginDisabled.status).toBe(403);
  });
});
