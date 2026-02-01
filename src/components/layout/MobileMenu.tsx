import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, TrendingUp, LogOut, Download, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOrganization } from '@/hooks/useOrganization';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { useAuth } from '@/contexts/AuthContext';
import { useBusinessNavigation, getFilteredNavItems } from '@/hooks/useBusinessNavigation';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { NotificationBell } from '@/components/notifications/NotificationBell';

// Email super admin centralisé
const SUPER_ADMIN_EMAIL = 'goussileroi@gmail.com';

export const MobileMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useOrganization();
  const { isEmployeeLoggedIn, employeeSession, clearEmployeeSession } = useEmployeeSession();
  const { user, signOut } = useAuth();
  const { navItems: businessNavItems } = useBusinessNavigation();
  
  // Vérification super admin inline
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;
  
  // CLIENT ADMIN: tout utilisateur connecté non-employé (super admin inclus)
  const isClientAdmin = user && !isEmployeeLoggedIn;

  const handleLogout = async () => {
    setIsOpen(false);
    if (isEmployeeLoggedIn) {
      clearEmployeeSession();
      navigate('/');
    } else {
      await signOut();
      navigate('/');
    }
  };

  const handleNavClick = () => {
    setIsOpen(false);
  };

  // Filtrer les items selon le rôle - CLIENT ADMIN voit tout (même si bloqué par FeatureGate)
  // Super admin ou admin d'organisation = montre les items admin
  // Employé = montre seulement les items non-admin
  const showAdminItems = isSuperAdmin || isAdmin || isClientAdmin;
  const filteredNavItems = getFilteredNavItems(businessNavItems, showAdminItems, isEmployeeLoggedIn);
  
  // Construire la liste finale des items de navigation
  let navItems = [...filteredNavItems];
  
  // Ajouter le lien d'installation pour admin et super admin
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
    <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border">
      <div className="flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground">
            <TrendingUp className="w-4 h-4" />
          </div>
          <span className="font-bold text-foreground">BilanClair</span>
        </div>
        
        <div className="flex items-center gap-1">
          <NotificationBell />
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-6 h-6" />
              </Button>
            </SheetTrigger>
          <SheetContent side="right" className="w-72 p-0">
            <SheetHeader className="p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary text-primary-foreground">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <SheetTitle className="text-lg">BilanClair</SheetTitle>
                  <p className="text-xs text-muted-foreground">{userLabel}</p>
                </div>
              </div>
            </SheetHeader>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map(({ to, icon: Icon, label }) => {
                const isActive = location.pathname === to || location.pathname.startsWith(to + '/');
                return (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={handleNavClick}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200',
                      'hover:bg-accent active:scale-[0.98]',
                      isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span className="font-medium">{label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="absolute bottom-0 left-0 right-0 px-4 py-4 border-t border-border bg-card">
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2 text-muted-foreground hover:text-destructive hover:border-destructive"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                Déconnexion
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-3">© 2024 BilanClair Pro</p>
            </div>
          </SheetContent>
          </Sheet>
        </div>
      </div>
    </div>
  );
};