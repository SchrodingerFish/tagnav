import axios from 'axios';
import { modal } from './modal';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

api.interceptors.response.use(
  (response) => {
    const res = response.data as ApiResponse<any>;
    if (res.code === 200) {
      return res.data;
    } else {
      console.error('API Error:', res.message);
      if (typeof window !== 'undefined') {
        modal.error(res.message || 'Error');
      }
      return Promise.reject(new Error(res.message || 'Error'));
    }
  },
  (error) => {
    console.error('HTTP Error:', error);
    if (typeof window !== 'undefined') {
      modal.error(error.message || 'Network Error');
    }
    return Promise.reject(error);
  }
);

export interface Tag {
  id: number;
  title: string;
  url: string;
  icon?: string;
  description?: string;
  categoryId?: number;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
  sortOrder: number;
}

export const tagService = {
  getAll: async (categoryId?: number, keyword?: string) => {
    const params = new URLSearchParams();
    if (categoryId) params.append('categoryId', categoryId.toString());
    if (keyword) params.append('keyword', keyword);
    return await api.get<any, Tag[]>(`/tags?${params.toString()}`);
  },
  create: async (tag: Omit<Tag, 'id'>) => {
    return await api.post<any, Tag>('/tags', tag);
  },
  update: async (id: number, tag: Partial<Tag>) => {
    return await api.put<any, Tag>(`/tags/${id}`, tag);
  },
  delete: async (id: number) => {
    await api.delete(`/tags/${id}`);
  },
};

export const categoryService = {
  getAll: async () => {
    return await api.get<any, Category[]>('/categories');
  },
  create: async (category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) => {
    return await api.post<any, Category>('/categories', category);
  },
  delete: async (id: number) => {
    await api.delete(`/categories/${id}`);
  },
};
