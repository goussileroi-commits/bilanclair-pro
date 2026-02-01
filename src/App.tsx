import React, { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { EmployeeSessionProvider, useEmployeeSession } from "@/contexts/EmployeeSessionContext";
import { AppLayout } from "@/components/layout/AppLayout";
import { EmployeeLogin } from "@/components/auth/EmployeeLogin";
import { UpdatePrompt } from "@/components/pwa/UpdatePrompt";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { usePerformanceMetrics, dnsPrefetch } from "@/hooks/usePerformance";
import { enforceHTTPS } from "@/lib/security";

// Email super admin centralisé
const SUPER_ADMIN_EMAIL = 'goussileroi@gmail.com';

// Lazy load pages for code splitting
const RoleSelection = lazy(() => import("./pages/RoleSelection"));
const Auth = lazy(() => import("./pages/Auth"));
const JoinOrganization = lazy(() => import("./pages/JoinOrganization"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Produits = lazy(() => import("./pages/Produits"));
const Ventes = lazy(() => import("./pages/Ventes"));
const Depenses = lazy(() => import("./pages/Depenses"));
const Bilan = lazy(() => import("./pages/Bilan"));
const Calculatrice = lazy(() => import("./pages/Calculatrice"));
const Parametres = lazy(() => import("./pages/Parametres"));
const EmployeesStats = lazy(() => import("./pages/EmployeesStats"));
const Install = lazy(() => import("./pages/Install"));
const SuperAdmin = lazy(() => import("./pages/SuperAdmin"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Loading fallback component
const PageLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-background">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Route protégée simplifiée - PAS DE BLOCAGE
const ProtectedRoute = ({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) => {
  const { user, loading } = useAuth();
  const { isEmployeeLoggedIn } = useEmployeeSession();
  
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  // Chargement initial uniquement
  if (loading) {
    return <PageLoader />;
  }

  // Session employé - accès limité
  if (isEmployeeLoggedIn) {
    if (adminOnly) {
      return <Navigate to="/ventes" replace />;
    }
    return <>{children}</>;
  }

  // Non connecté -> page d'accueil
  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Super admin a accès à TOUT, toujours
  if (isSuperAdmin) {
    return <>{children}</>;
  }

  // Utilisateur normal - pas de blocage, laisser passer
  // Les restrictions sont gérées par FeatureGate dans les pages
  return <>{children}</>;
};

const AppRoutes = () => {
  const { user, loading } = useAuth();
  const { isEmployeeLoggedIn } = useEmployeeSession();
  
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  // Initialiser les notifications temps réel
  useRealtimeNotifications((notification) => {
    console.log('Notification reçue:', notification);
  });

  // Mesurer la performance
  usePerformanceMetrics();

  // Afficher loader uniquement pendant le chargement auth initial
  if (loading) {
    return <PageLoader />;
  }

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Page d'accueil - Sélection du mode */}
        <Route
          path="/"
          element={
            // Employé connecté -> Ventes
            isEmployeeLoggedIn ? <Navigate to="/ventes" replace /> :
            // Super admin connecté -> Dashboard
            user && isSuperAdmin ? <Navigate to="/dashboard" replace /> :
            // Utilisateur connecté -> Dashboard
            user ? <Navigate to="/dashboard" replace /> :
            // Sinon -> page de sélection
            <RoleSelection />
          }
        />

        {/* Connexion employé */}
        <Route
          path="/employee-login"
          element={
            isEmployeeLoggedIn ? <Navigate to="/ventes" replace /> : <EmployeeLogin />
          }
        />

        {/* Authentification admin */}
        <Route
          path="/auth"
          element={
            // Super admin connecté -> Dashboard
            user && isSuperAdmin ? <Navigate to="/dashboard" replace /> :
            // Utilisateur connecté -> Dashboard
            user ? <Navigate to="/dashboard" replace /> : 
            <Auth />
          }
        />

        {/* Rejoindre une organisation */}
        <Route path="/join" element={<JoinOrganization />} />

        {/* Routes protégées dans l'AppLayout */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          {/* Dashboard - accessible à tous les connectés */}
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="admin/dashboard" element={<Navigate to="/dashboard" replace />} />

          {/* Paramètres - accessible à tous les connectés */}
          <Route path="parametres" element={<Parametres />} />

          {/* Routes avec FeatureGate (bloquées pour plan gratuit) */}
          <Route path="produits" element={<Produits />} />
          <Route path="depenses" element={<Depenses />} />
          <Route path="bilan" element={<Bilan />} />
          <Route path="employees-stats" element={<EmployeesStats />} />

          {/* Routes pour tous */}
          <Route path="ventes" element={<Ventes />} />
          <Route path="calculatrice" element={<Calculatrice />} />
          <Route path="install" element={<Install />} />
          
          {/* Route Super-Admin - Panel Générateur de Codes */}
          <Route path="super-admin" element={<SuperAdmin />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

const App = () => {
  // Initialiser la sécurité
  useEffect(() => {
    enforceHTTPS();
    // DNS prefetch pour Supabase
    dnsPrefetch('frkzmqiincjkmqzcwizr.supabase.co');
    // Demander permission pour notifications
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <EmployeeSessionProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <AppRoutes />
              </BrowserRouter>
              <UpdatePrompt />
            </TooltipProvider>
          </EmployeeSessionProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
