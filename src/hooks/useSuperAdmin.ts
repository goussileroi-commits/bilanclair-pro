import { useAuth } from '@/contexts/AuthContext';

// Email unique du super-administrateur - centralisé ici
export const SUPER_ADMIN_EMAIL = 'goussileroi@gmail.com';

export function useSuperAdmin() {
  const { user, loading } = useAuth();

  // Vérification directe par email - simple et sécurisée
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  return {
    isSuperAdmin,
    isLoading: loading,
  };
}
