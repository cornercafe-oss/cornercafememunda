import { createClient } from '@insforge/sdk';

const baseUrl = import.meta.env.VITE_INSFORGE_URL?.trim() ?? '';
const anonKey = import.meta.env.VITE_INSFORGE_ANON_KEY?.trim() ?? '';

export const insforge = createClient({ baseUrl, anonKey });

export function isInsForgeConfigured(): boolean {
  return Boolean(baseUrl && anonKey);
}
