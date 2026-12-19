import { HomeClient } from '@/components/HomeClient';
import { TOKEN_COOKIE } from '@/lib/auth';
import type { ApiResponse, Category, Tag } from '@/lib/api';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

interface InitialData {
  categories: Category[];
  tags: Tag[];
}

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';

async function fetchJson<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}` },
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
    const cookieStore = await cookies();
    const token = cookieStore.get(TOKEN_COOKIE)?.value;
    if (!token) {
      return null;
    }
    const [categories, tags] = await Promise.all([
      fetchJson<Category[]>('/api/categories', token),
      fetchJson<Tag[]>('/api/tags', token),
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
