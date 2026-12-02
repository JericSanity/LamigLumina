// Set VITE_API_BASE in .env if your PHP API is hosted somewhere other than /api.
const BASE = import.meta.env.VITE_API_BASE || "/api";

async function request(file, method = "GET", data = null, query = "") {
  const options = {
    method,
    credentials: "include",
    headers: { Accept: "application/json" }
  };
  if (data !== null) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(data);
  }
  const response = await fetch(`${BASE}/${file}.php${query}`, options);
  let result;
  try { result = await response.json(); }
  catch { throw new Error("The API did not return JSON. Check the PHP endpoint and API URL."); }
  if (!response.ok || result.success === false) {
    throw new Error(result.message || `Request failed (${response.status})`);
  }
  return result;
}

export const api = {
  login: (data) => request("login", "POST", data),
  register: (data) => request("register", "POST", data),
  logout: () => request("logout", "POST", {}),
  units: () => request("aircon_units"),
  addUnit: (data) => request("aircon_units", "POST", data),
  updateUnit: (data) => request("aircon_units", "PUT", data),
  deleteUnit: (id) => request("aircon_units", "DELETE", null, `?id=${encodeURIComponent(id)}`),
  bookings: () => request("bookings"),
  addBooking: (data) => request("bookings", "POST", data),
  updateBooking: (data) => request("bookings", "PUT", data),
  deleteBooking: (id) => request("bookings", "DELETE", null, `?id=${encodeURIComponent(id)}`),
  technicians: () => request("technicians"),
  addTechnician: (data) => request("technicians", "POST", data),
  updateTechnician: (data) => request("technicians", "PUT", data),
  deleteTechnician: (id) => request("technicians", "DELETE", null, `?id=${encodeURIComponent(id)}`)
};