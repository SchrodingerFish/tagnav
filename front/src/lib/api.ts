import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import toast from 'react-hot-toast';
import { clearAuthToken, getAuthToken, requestAuth } from './auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// Discard late responses before they can update the UI or log out a newer session.
function checkSession(config?: InternalAxiosRequestConfig) {
  if (!config) return;
  const token = getAuthToken();
  const expected = token ? `Bearer ${token}` : undefined;
  if (config.headers.get('Authorization') !== expected) {
    throw new axios.CanceledError('Session changed');
  }
}

function handleUnauthorized() {
  clearAuthToken();
  requestAuth();
}

function isPublicAuthRequest(url?: string) {
  return Boolean(url && (url.startsWith('/auth/login') || url.startsWith('/auth/register')));
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface Tag {
  id: number;
  title: string;
  url: string;
  icon?: string;
  description?: string;
  categoryId?: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: number;
  name: string;
  sortOrder: number;
  isSystem?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: number;
  username: string;
  email?: string | null;
  phone?: string | null;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterPayload {
  username: string;
  password: string;
  email?: string;
  phone?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface UpdateProfilePayload {
  username: string;
  email?: string;
  phone?: string;
  currentPassword?: string;
  newPassword?: string;
}

export type TagPayload = Pick<Tag, 'title' | 'url' | 'icon' | 'description' | 'categoryId'>;
export type CategoryPayload = Pick<Category, 'name' | 'sortOrder'>;

api.interceptors.response.use(
  (response) => {
    checkSession(response.config);
    const res = response.data as ApiResponse<unknown>;
    if (res && typeof res === 'object' && 'code' in res) {
      if (res.code === 200) {
        return res.data;
      }
      if (res.code === 401 && !isPublicAuthRequest(response.config.url)) {
        handleUnauthorized();
        return Promise.reject(new Error(res.message || 'Unauthorized'));
      }
      const message = res.message || 'Error';
      toast.error(message, { id: message });
      return Promise.reject(new Error(message));
    }
    return response.data;
  },
  (error) => {
    if (axios.isCancel(error)) return Promise.reject(error);
    checkSession(error.config);
    const data = error.response?.data as Partial<ApiResponse<unknown>> | undefined;
    if (
      (error.response?.status === 401 || data?.code === 401) &&
      !isPublicAuthRequest(error.config?.url)
    ) {
      handleUnauthorized();
      return Promise.reject(new Error(data?.message || 'Unauthorized'));
    }
    const message =
      data?.message ||
      (error.code === 'ECONNABORTED' ? 'Request timed out' : error.message || 'Network Error');
    toast.error(message, { id: message });
    return Promise.reject(new Error(message));
  }
);

const request = {
  get: <T>(url: string, config?: AxiosRequestConfig) => api.get<unknown, T>(url, config),
  post: <T>(url: string, data?: unknown) => api.post<unknown, T>(url, data),
  put: <T>(url: string, data?: unknown) => api.put<unknown, T>(url, data),
  delete: <T = void>(url: string) => api.delete<unknown, T>(url),
};

export const authService = {
  register: (payload: RegisterPayload) => request.post<AuthResponse>('/auth/register', payload),
  login: (payload: LoginPayload) => request.post<AuthResponse>('/auth/login', payload),
  me: (signal?: AbortSignal) => request.get<User>('/auth/me', { signal }),
  logout: () => request.post<void>('/auth/logout'),
  updateProfile: (payload: UpdateProfilePayload) => request.put<User>('/auth/profile', payload),
};

export const adminService = {
  listUsers: (signal?: AbortSignal) => request.get<User[]>('/admin/users', { signal }),
  updateRole: (id: number, role: UserRole) =>
    request.put<User>(`/admin/users/${id}/role`, { role }),
};

export const tagService = {
  getAll: (categoryId?: number, keyword?: string, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    if (categoryId !== undefined && categoryId !== null) {
      params.append('categoryId', categoryId.toString());
    }
    if (keyword) {
      params.append('keyword', keyword);
    }
    const query = params.toString();
    return request.get<Tag[]>(query ? `/tags?${query}` : '/tags', { signal });
  },
  create: (tag: TagPayload) => request.post<Tag>('/tags', tag),
  update: (id: number, tag: TagPayload) => request.put<Tag>(`/tags/${id}`, tag),
  delete: (id: number) => request.delete(`/tags/${id}`),
};

export const categoryService = {
  getAll: (signal?: AbortSignal) => request.get<Category[]>('/categories', { signal }),
  create: (category: CategoryPayload) => request.post<Category>('/categories', category),
  delete: (id: number) => request.delete(`/categories/${id}`),
};
