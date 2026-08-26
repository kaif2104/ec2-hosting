import axios from "axios";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const client = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

export const getProducts = () => client.get("/products").then((r) => r.data);

export const getProduct = (id) => client.get(`/products/${id}`).then((r) => r.data);

export const createProduct = (product) =>
  client.post("/products", product).then((r) => r.data);

export const updateProduct = (id, product) =>
  client.put(`/products/${id}`, product).then((r) => r.data);

export const deleteProduct = (id) => client.delete(`/products/${id}`);

export default client;
