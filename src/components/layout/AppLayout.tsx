import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileMenu } from './MobileMenu';
import { OfflineIndicator } from './OfflineIndicator';
import { AIBusinessChat } from '@/components/ai/AIBusinessChat';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Desktop sidebar */}
      <Sidebar />
      
      {/* Mobile hamburger menu */}
      <MobileMenu />
      
      {/* Main content - pt-14 pour le header mobile */}
      <main className="md:ml-64 min-h-screen pt-14 md:pt-0 overflow-x-hidden">
        <div className="container mx-auto px-4 py-6 max-w-4xl w-full overflow-x-hidden">
          <Outlet />
        </div>
      </main>
      
      <OfflineIndicator />
      
      {/* AI Chat (Premium only) */}
      <AIBusinessChat />
    </div>
  );
};
