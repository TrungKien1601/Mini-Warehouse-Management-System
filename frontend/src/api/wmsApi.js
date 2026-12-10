import axiosClient from "./axiosClient";

export const authApi = {
  login: (payload) => axiosClient.post("/auth/login", payload).then((r) => r.data),
  getMe: () => axiosClient.get("/auth/me").then((r) => r.data),
};

export const dashboardApi = {
  getSummary: () => axiosClient.get("/dashboard/summary").then((r) => r.data),
};

export const categoryApi = {
  list: (params) => axiosClient.get("/categories", { params }).then((r) => r.data),
  create: (payload) => axiosClient.post("/categories", payload).then((r) => r.data),
  update: (id, payload) =>
    axiosClient.put(`/categories/${id}`, payload).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/categories/${id}`).then((r) => r.data),
};

export const supplierApi = {
  list: (params) => axiosClient.get("/suppliers", { params }).then((r) => r.data),
  create: (payload) => axiosClient.post("/suppliers", payload).then((r) => r.data),
  update: (id, payload) =>
    axiosClient.put(`/suppliers/${id}`, payload).then((r) => r.data),
  remove: (id) => axiosClient.delete(`/suppliers/${id}`).then((r) => r.data),
};

export const productApi = {
  list: (params) => axiosClient.get("/products", { params }).then((r) => r.data),
  getById: (id) => axiosClient.get(`/products/${id}`).then((r) => r.data),
  create: (formData) =>
    axiosClient
      .post("/products", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  update: (id, formData) =>
    axiosClient
      .put(`/products/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  remove: (id) => axiosClient.delete(`/products/${id}`).then((r) => r.data),
  downloadImportTemplate: () =>
    axiosClient.get("/products/import-template", { responseType: "blob" }),
  importCsv: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return axiosClient
      .post("/products/import-csv", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
};

export const stockApi = {
  stockIn: (payload) => axiosClient.post("/stock/in", payload).then((r) => r.data),
  stockOut: (payload) => axiosClient.post("/stock/out", payload).then((r) => r.data),
  adjust: (payload) => axiosClient.post("/stock/adjust", payload).then((r) => r.data),
  listMovements: (params) =>
    axiosClient.get("/stock/movements", { params }).then((r) => r.data),
  exportCsv: (params) =>
    axiosClient.get("/stock/movements/export", {
      params,
      responseType: "blob",
    }),
};

export const userApi = {
  list: (params) => axiosClient.get("/users", { params }).then((r) => r.data),
  create: (payload) => axiosClient.post("/users", payload).then((r) => r.data),
  updateStatus: (id, isActive) =>
    axiosClient.patch(`/users/${id}/status`, { isActive }).then((r) => r.data),
};
