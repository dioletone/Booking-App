import axios from 'axios';

// Centralised, environment-configurable API base.
//
// In production, set REACT_APP_API_URL at build time:
//   - "/api"                      when the API server also serves this client
//                                 (single-service deploy — same origin)
//   - "https://your-api.host/api" when the API is a separate origin
//
// Falls back to the local dev backend. Setting axios.defaults.baseURL here
// means every axios call can use a relative path ("/auth/login", etc.).
export const API_BASE =
  process.env.REACT_APP_API_URL || '';

axios.defaults.baseURL = API_BASE;
