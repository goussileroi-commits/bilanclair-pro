import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { TrendingUp, LogOut, Download, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOrganization } from '@/hooks/useOrganization';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { useAuth } from '@/contexts/AuthContext';
import { useBusinessNavigation, getFilteredNavItems } from '@/hooks/useBusinessNavigation';
import { Button } from '@/components/ui/button';
import { NotificationBell } from '@/components/notifications/NotificationBell';

// Email super admin centralisé
const SUPER_ADMIN_EMAIL = 'goussileroi@gmail.com';

export const Sidebar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useOrganization();
  const { isEmployeeLoggedIn, employeeSession, clearEmployeeSession } = useEmployeeSession();
  const { user, signOut } = useAuth();
  const { navItems: businessNavItems } = useBusinessNavigation();
  
  // Vérification super admin inline
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;
  
  // CLIENT ADMIN: tout utilisateur connecté non-employé
  // Un client admin doit voir toutes les pages (même si bloquées par FeatureGate)
  const isClientAdmin = user && !isEmployeeLoggedIn;

  const handleLogout = async () => {
    if (isEmployeeLoggedIn) {
      clearEmployeeSession();
      navigate('/');
    } else {
      await signOut();
      navigate('/');
    }
  };

  // Filtrer les items selon le rôle
  // CLIENT ADMIN voit tout (pages bloquées par FeatureGate si pas de plan)
  // EMPLOYÉ voit seulement les items non-admin
  const showAdminItems = isSuperAdmin || isAdmin || isClientAdmin;
  const filteredNavItems = getFilteredNavItems(businessNavItems, showAdminItems, isEmployeeLoggedIn);
  
  // Construire la liste finale des items de navigation
  let navItems = [...filteredNavItems];
  
  // Ajouter le lien d'installation pour tout client admin
  if (isClientAdmin) {
    navItems.push({ to: '/install', icon: Download, label: 'Installer l\'app' });
  }
  
  // Ajouter le lien Panel Codes UNIQUEMENT pour le super admin
  if (isSuperAdmin) {
    navItems.push({ to: '/super-admin', icon: Shield, label: 'Panel Codes' });
  }

  const userLabel = isEmployeeLoggedIn 
    ? `Employé: ${employeeSession?.employeeName}` 
    : isSuperAdmin 
      ? 'Super Administrateur'
      : 'Administrateur';

  return (
    <aside className="hidden md:flex flex-col w-64 h-screen bg-card border-r border-border fixed left-0 top-0">
      <div className="flex items-center justify-between px-6 py-5 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-primary-foreground">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-foreground">BilanClair</h1>
            <p className="text-xs text-muted-foreground truncate max-w-[100px]">{userLabel}</p>
          </div>
        </div>
        <NotificationBell />
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => {
          const isActive = location.pathname === to || location.pathname.startsWith(to + '/');
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200',
                'hover:bg-accent active:scale-[0.98]',
                isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium truncate">{label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-border space-y-3">
        <Button 
          variant="outline" 
          className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive hover:border-destructive"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          Déconnexion
        </Button>
        <p className="text-xs text-muted-foreground text-center">© 2024 BilanClair Pro</p>
      </div>
    </aside>
  );
};
