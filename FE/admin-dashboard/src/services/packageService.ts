import api from "./apiConfig";

export const STANDARD_POST_LIMIT = 15;

export interface UpsertPackagePayload {
  name: string;
  description?: string;
  price: number;
  durationDays: number;
  features?: string | Record<string, unknown> | string[];
}

const packageService = {
  getPackages: () => {
    return api.get("/api/packages");
  },

  getMySubscription: () => {
    return api.get("/api/packages/my-subscription");
  },

  cancelPendingSubscription: (transactionId: number) => {
    return api.delete(`/api/packages/my-subscription/pending/${transactionId}`);
  },

  cancelActiveSubscription: () => {
    return api.post("/api/packages/my-subscription/cancel-active");
  },

  getOrder: (id: number) => api.get(`/api/packages/orders/${id}`).then(r => r.data),

  registerPackage: (data: {
    package_id: number;
    payment_method: string;
  }) => {
    return api.post("/api/packages/register", data);
  },

  createPackage: (payload: UpsertPackagePayload) => {
    return api.post("/api/admin/packages", payload);
  },

  updatePackage: (packageId: number, payload: UpsertPackagePayload) => {
    return api.put(`/api/admin/packages/${packageId}`, payload);
  },

  deletePackage: (packageId: number) => {
    return api.delete(`/api/admin/packages/${packageId}`);
  },

  standardizePackages: () => {
    return api.post("/api/admin/packages/standardize");
  },
};

export default packageService;
