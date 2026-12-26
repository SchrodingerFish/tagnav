import { HomeShell } from '@/components/HomeShell';
import type { InitialData } from '@/components/HomeClient';
import { TOKEN_COOKIE } from '@/lib/auth';
import type { ApiResponse, Category, TagPage } from '@/lib/api';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8080';

async function fetchData<T>(path: string, token: string, valid: (data: T) => boolean): Promise<T | undefined> {
  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    const body = (await response.json()) as ApiResponse<T>;
    if (body.code !== 200 || !valid(body.data)) {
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
    fetchData<Category[]>('/api/categories', token, Array.isArray),
    fetchData<TagPage>('/api/tags/page', token, (page) =>
      Array.isArray(page?.items) && (page.nextCursor === null || typeof page.nextCursor === 'string')),
  ]);
  return { categories, tags };
}

export default async function Page() {
  const initialData = await loadInitialData();
  return <HomeShell initialData={initialData} />;
}
