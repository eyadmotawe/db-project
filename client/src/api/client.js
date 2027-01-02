import { ApiError, mockApiFetch } from './mockApi.js';

export { ApiError };

export async function apiFetch(path, options = {}) {
  return mockApiFetch(path, options);
}
