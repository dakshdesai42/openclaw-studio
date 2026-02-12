import { getSession } from "next-auth/react";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

const studioApiKey = process.env.NEXT_PUBLIC_STUDIO_API_KEY;

export async function apiHeaders(extra?: HeadersInit) {
  const headers = new Headers(extra);
  if (studioApiKey) {
    headers.set("x-studio-api-key", studioApiKey);
  }

  const session = await getSession();
  if (session?.studioToken) {
    headers.set("authorization", `Bearer ${session.studioToken}`);
  }

  return headers;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = await apiHeaders(init.headers);
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers
  });
}
