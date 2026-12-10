const swaggerUi = require("swagger-ui-express");

const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Mini Warehouse Management System API",
    version: "1.0.0",
    description:
      "RESTful API for Mini WMS featuring JWT auth, RBAC (ADMIN/STAFF), atomic stock-in/out audit trails, and inventory analytics.",
  },
  servers: [{ url: "/api/v1", description: "API v1" }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  security: [{ BearerAuth: [] }],
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Health check",
        security: [],
        responses: { 200: { description: "Service is up" } },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login with email and password",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", example: "admin@wms.local" },
                  password: { type: "string", example: "Admin@123" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Returns accessToken and user profile" },
          401: { description: "Invalid credentials" },
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get current authenticated user",
        responses: { 200: { description: "Current user DTO" } },
      },
    },
    "/users": {
      get: {
        tags: ["Users (Admin)"],
        summary: "List users with pagination",
        responses: { 200: { description: "Paginated users list" } },
      },
      post: {
        tags: ["Users (Admin)"],
        summary: "Create a new STAFF or ADMIN user",
        responses: { 201: { description: "User created" } },
      },
    },
    "/users/{id}/status": {
      patch: {
        tags: ["Users (Admin)"],
        summary: "Activate or deactivate a user account",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: { 200: { description: "Status updated" } },
      },
    },
    "/categories": {
      get: {
        tags: ["Categories"],
        summary: "List categories",
        responses: { 200: { description: "Category list" } },
      },
      post: {
        tags: ["Categories"],
        summary: "Create category (Admin)",
        responses: { 201: { description: "Category created" } },
      },
    },
    "/suppliers": {
      get: {
        tags: ["Suppliers"],
        summary: "List suppliers",
        responses: { 200: { description: "Supplier list" } },
      },
      post: {
        tags: ["Suppliers"],
        summary: "Create supplier (Admin)",
        responses: { 201: { description: "Supplier created" } },
      },
    },
    "/products": {
      get: {
        tags: ["Products"],
        summary: "List products with search, filter, sort, and pagination",
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "categoryId", in: "query", schema: { type: "string" } },
          { name: "lowStock", in: "query", schema: { type: "boolean" } },
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
        ],
        responses: { 200: { description: "Paginated products" } },
      },
      post: {
        tags: ["Products"],
        summary: "Create SKU (Admin)",
        responses: { 201: { description: "Product created" } },
      },
    },
    "/products/import-template": {
      get: {
        tags: ["Products"],
        summary: "Download CSV template for bulk SKU import (Admin)",
        responses: { 200: { description: "CSV template stream" } },
      },
    },
    "/products/import-csv": {
      post: {
        tags: ["Products"],
        summary: "Bulk import SKUs from CSV file (Admin)",
        responses: { 201: { description: "Import summary with row errors" } },
      },
    },
    "/products/{id}": {
      get: {
        tags: ["Products"],
        summary: "Get SKU details and recent movements",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: { 200: { description: "Product detail" } },
      },
      put: {
        tags: ["Products"],
        summary: "Update SKU metadata (Admin, quantity immutable)",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: { 200: { description: "Product updated" } },
      },
      delete: {
        tags: ["Products"],
        summary: "Soft delete SKU (Admin)",
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string" } },
        ],
        responses: { 200: { description: "Product soft deleted" } },
      },
    },
    "/stock/in": {
      post: {
        tags: ["Stock Operations"],
        summary: "Record stock-in transaction",
        responses: { 201: { description: "Stock increased & movement logged" } },
      },
    },
    "/stock/out": {
      post: {
        tags: ["Stock Operations"],
        summary: "Record atomic stock-out transaction (prevents negative stock)",
        responses: {
          201: { description: "Stock decreased & movement logged" },
          400: { description: "Insufficient stock" },
        },
      },
    },
    "/stock/adjust": {
      post: {
        tags: ["Stock Operations"],
        summary: "Admin stocktake adjustment to reconcile physical counts",
        responses: {
          201: { description: "Stock adjusted & ADJUST movement logged" },
          403: { description: "Admin role required" },
        },
      },
    },
    "/stock/movements": {
      get: {
        tags: ["Stock Operations"],
        summary: "List immutable stock movement audit logs",
        responses: { 200: { description: "Paginated movements" } },
      },
    },
    "/stock/movements/export": {
      get: {
        tags: ["Stock Operations"],
        summary: "Export filtered stock movements as CSV",
        responses: { 200: { description: "CSV file stream" } },
      },
    },
    "/dashboard/summary": {
      get: {
        tags: ["Dashboard"],
        summary: "Inventory KPIs, low-stock alerts, and 7-day movement summary",
        responses: { 200: { description: "Dashboard summary payload" } },
      },
    },
  },
};

function setupSwagger(app) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

module.exports = { setupSwagger, swaggerSpec };
