import api from "./api";
import { getTabAuthToken } from "../context/tabSession";

// Use Axios's CommonJS browser build with CRA's Jest runner and an in-memory adapter.
jest.mock("axios", () => jest.requireActual("axios/dist/browser/axios.cjs"));

test("a late 401 belongs to the account that sent the request", async () => {
  sessionStorage.setItem("token", "first-token");
  const request = api.get("/employer/profile", {
    adapter: async config => {
      expect(config.headers.Authorization).toBe("Bearer first-token");
      sessionStorage.setItem("token", "new-token");
      throw { config, response: { status: 401 } };
    },
  });
  await expect(request).rejects.toMatchObject({ response: { status: 401 } });
  expect(getTabAuthToken()).toBe("new-token");
  expect(sessionStorage.getItem("tab_logged_out")).toBeNull();
});

test("incorrect credentials at sign-in leave the active session available", async () => {
  sessionStorage.setItem("token", "active-token");
  const request = api.post("/auth/login", {}, {
    adapter: async config => { throw { config, response: { status: 401 } }; },
  });
  await expect(request).rejects.toMatchObject({ response: { status: 401 } });
  expect(getTabAuthToken()).toBe("active-token");
});
