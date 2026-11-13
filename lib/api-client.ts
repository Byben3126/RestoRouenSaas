import axios from 'axios';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3080';

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});
