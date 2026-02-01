import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOrganization } from '@/hooks/useOrganization';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { useAuth } from '@/contexts/AuthContext';
import { useBusinessNavigation, getFilteredNavItems } from '@/hooks/useBusinessNavigation';

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useOrganization();
  const { isEmployeeLoggedIn, clearEmployeeSession } = useEmployeeSession();
  const { signOut } = useAuth();
  const { navItems: businessNavItems } = useBusinessNavigation();

  const handleLogout = async () => {
    if (isEmployeeLoggedIn) {
      clearEmployeeSession();
      navigate('/');
    } else {
      await signOut();
      navigate('/');
    }
  };

  // Filtrer les items selon le rôle (exclure Dashboard sur mobile pour gagner de l'espace)
  const filteredNavItems = getFilteredNavItems(businessNavItems, isAdmin, isEmployeeLoggedIn)
    .filter(item => item.to !== '/dashboard'); // Dashboard accessible via sidebar desktop

  // Limiter à 5 éléments max sur mobile (+ bouton déconnexion)
  const mobileNavItems = filteredNavItems.slice(0, 5);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border pb-safe md:hidden">
      <div className="flex items-center justify-around h-16 px-1">
        {mobileNavItems.map(({ to, icon: Icon, label, labelShort }) => {
          const isActive = location.pathname === to || location.pathname.startsWith(to + '/');
          const displayLabel = labelShort || label;
          
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-lg transition-all duration-200 min-w-0 flex-1',
                'active:scale-95',
                isActive 
                  ? 'text-primary' 
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className={cn('w-5 h-5 flex-shrink-0', isActive && 'stroke-[2.5]')} />
              <span className={cn(
                'text-[10px] truncate max-w-full', 
                isActive && 'font-semibold'
              )}>
                {displayLabel}
              </span>
              {isActive && (
                <div className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" />
              )}
            </NavLink>
          );
        })}

        {/* Logout button */}
        <button
          onClick={handleLogout}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-lg transition-all duration-200 min-w-0 flex-1',
            'active:scale-95 text-muted-foreground hover:text-destructive'
          )}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span className="text-[10px]">Sortir</span>
        </button>
      </div>
    </nav>
  );
};
