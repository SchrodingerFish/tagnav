import { HomeShell } from '@/components/HomeShell';
import type { InitialData } from '@/components/HomeClient';
import { TOKEN_COOKIE } from '@/lib/auth';
import type { ApiResponse, Category, Tag } from '@/lib/api';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';

async function fetchList<T>(path: string, token: string): Promise<T[] | undefined> {
  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    const body = (await response.json()) as ApiResponse<T[]>;
    if (body.code !== 200 || !Array.isArray(body.data)) {
      throw new Error('Invalid list response');
    }
    return body.data;
  } catch (error) {
    console.warn('SSR list unavailable, falling back to client fetch:', path, error);
    return undefined;
  }
}

async function loadInitialData(): Promise<InitialData | null> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;

  const [categories, tags] = await Promise.all([
    fetchList<Category>('/api/categories', token),
    fetchList<Tag>('/api/tags', token),
  ]);
  return { categories, tags };
}

export default async function Page() {
  const initialData = await loadInitialData();
  return <HomeShell initialData={initialData} />;
}
