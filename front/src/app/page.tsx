import { HomeClient } from '@/components/HomeClient';
import type { ApiResponse, Category, Tag } from '@/lib/api';

export const dynamic = 'force-dynamic';

interface InitialData {
  categories: Category[];
  tags: Tag[];
}

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  const body = (await response.json()) as ApiResponse<T>;
  if (body.code !== 200) {
    throw new Error(body.message || 'Request failed');
  }
  return body.data;
}

async function loadInitialData(): Promise<InitialData | null> {
  try {
    const [categories, tags] = await Promise.all([
      fetchJson<Category[]>('/api/categories'),
      fetchJson<Tag[]>('/api/tags'),
    ]);
    return { categories, tags };
  } catch (error) {
    console.warn('SSR initial data unavailable, falling back to client fetch:', error);
    return null;
  }
}

export default async function Page() {
  const initialData = await loadInitialData();
  return <HomeClient initialData={initialData} />;
}
