
import api from "./api";

const authService = {
  register: async (userData) => {
    const response = await api.post("/api/auth/register", userData);
    return response.data;
  },

  login: async (credentials) => {
    const response = await api.post("/api/auth/login", credentials);

    const { access_token } = response.data;

    localStorage.setItem("access_token", access_token);

    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get("/api/auth/me");
    return response.data;
  },

  logout: () => {
    localStorage.removeItem("access_token");
  }
};

export default authService;
