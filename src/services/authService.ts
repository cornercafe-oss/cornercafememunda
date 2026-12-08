import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type AdminUser = {
  id: string;
  email: string;
};

async function isAuthorizedMenuAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('menu_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not verify admin permissions: ${error.message}`);
  }
  return Boolean(data?.user_id);
}

export async function restoreAdminSession(): Promise<AdminUser | null> {
  if (!isSupabaseConfigured()) return null;

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(sessionError.message);
  if (!sessionData.session) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error) return null;

  const user = data?.user;
  if (!user?.id || !user.email) return null;

  const allowed = await isAuthorizedMenuAdmin(user.id);
  if (!allowed) {
    await supabase.auth.signOut();
    return null;
  }

  return { id: user.id, email: user.email };
}

const OWNER_USERNAME_ALIASES: Record<string, string> = {
  cornercafe: 'cornercafememunda@gmail.com',
};

export async function signInAdmin(identifier: string, password: string): Promise<AdminUser> {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    );
  }

  const trimmed = identifier.trim().toLowerCase();
  const normalizedEmail = OWNER_USERNAME_ALIASES[trimmed] ?? trimmed;
  if (!normalizedEmail || !password) {
    throw new Error('Enter both your username and password.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    if (/email not confirmed/i.test(error.message)) {
      throw new Error('Please verify your email address in Supabase before signing in.');
    }
    if (error.status && error.status >= 500) {
      throw new Error('Authentication service is temporarily unavailable. Please try again.');
    }
    throw new Error('Invalid username or password.');
  }

  const user = data?.user;
  if (!user?.id || !user.email) {
    throw new Error('Sign-in did not return an active user session.');
  }

  const allowed = await isAuthorizedMenuAdmin(user.id);
  if (!allowed) {
    await supabase.auth.signOut();
    throw new Error('This account is not authorized to manage the menu.');
  }

  return { id: user.id, email: user.email };
}

export async function signOutAdmin(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}
