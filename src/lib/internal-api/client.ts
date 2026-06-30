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
  
  if (!url || !process.env.AI_SERVICE_URL) {
    throw new Error(`AI_SERVICE_URL is not configured (attempted: ${url})`);
  }

  if (!secret) {
    throw new Error("INTERNAL_API_SECRET is not configured");
  }

  let res: Response;
  try {
    console.log(`[FastAPI] Calling ${url}...`);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 300000); // 300s timeout

    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${secret}`,
        ...headers,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
  } catch (error) {
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        throw new Error(`FastAPI call timeout to ${url} (300s exceeded)`);
      }
      console.error(`[FastAPI] Error calling ${url}:`, error.message, error.cause);
      throw new Error(`Failed to call ${path}: ${error.message} (${error.cause})`);
    }
    throw new Error(`Failed to call ${path}: ${String(error)}`);
  }

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    console.error("Internal API Error", res.status, path, sanitizeLogErrorMessage(errorText));
    throw new Error(`Internal service error: ${res.status} - ${errorText}`);
  }
  
  const data = await res.json() as Promise<T>;
  console.log(`[FastAPI] Success: ${path}`);
  return data;
}

