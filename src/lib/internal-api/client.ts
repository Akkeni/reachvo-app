import { sanitizeLogErrorMessage } from '@/lib/utils/sanitizer';

// Server-side ONLY — never import in 'use client' components
if (typeof window !== 'undefined') {
  throw new Error("This module can only be executed on the server side");
}

export async function callFastAPI<T>(
  path: string, 
  body: unknown, 
  headers?: Record<string, string>
): Promise<T> {
  const url = `${process.env.AI_SERVICE_URL}${path}`;
  const secret = process.env.INTERNAL_API_SECRET;
  
  if (!secret) {
    throw new Error("INTERNAL_API_SECRET is not configured");
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${secret}`,
      ...headers,
    },
    body: JSON.stringify(body),
  });
  
  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    console.error("Internal API Error", res.status, path, sanitizeLogErrorMessage(errorText));
    throw new Error(`Internal service error: ${res.status}`);
  }
  
  return res.json() as Promise<T>;
}

