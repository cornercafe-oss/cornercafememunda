import { insforge, isInsForgeConfigured } from '../lib/insforge';

export type AdminUser = {
  id: string;
  email: string;
};

async function isAuthorizedMenuAdmin(userId: string): Promise<boolean> {
  const { data, error } = await insforge.database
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
  if (!isInsForgeConfigured()) return null;
  const { data, error } = await insforge.auth.getCurrentUser();
  if (error) throw new Error(error.message);

  const user = data?.user;
  if (!user?.id || !user.email) return null;

  const allowed = await isAuthorizedMenuAdmin(user.id);
  if (!allowed) {
    await insforge.auth.signOut();
    return null;
  }

  return { id: user.id, email: user.email };
}

const OWNER_USERNAME_ALIASES: Record<string, string> = {
  cornercafe: 'cornercafememunda@gmail.com',
};

export async function signInAdmin(identifier: string, password: string): Promise<AdminUser> {
  if (!isInsForgeConfigured()) {
    throw new Error(
      'InsForge is not configured. Add VITE_INSFORGE_URL and VITE_INSFORGE_ANON_KEY.',
    );
  }

  const trimmed = identifier.trim().toLowerCase();
  const normalizedEmail = OWNER_USERNAME_ALIASES[trimmed] ?? trimmed;
  if (!normalizedEmail || !password) {
    throw new Error('Enter both your username and password.');
  }

  const { data, error } = await insforge.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 403) {
      throw new Error('Please verify your email address in InsForge before signing in.');
    }
    throw new Error('Invalid username or password.');
  }

  const user = data?.user;
  if (!user?.id || !user.email) {
    throw new Error('Sign-in did not return an active user session.');
  }

  const allowed = await isAuthorizedMenuAdmin(user.id);
  if (!allowed) {
    await insforge.auth.signOut();
    throw new Error('This account is not authorized to manage the menu.');
  }

  return { id: user.id, email: user.email };
}

export async function signOutAdmin(): Promise<void> {
  const { error } = await insforge.auth.signOut();
  if (error) throw new Error(error.message);
}
