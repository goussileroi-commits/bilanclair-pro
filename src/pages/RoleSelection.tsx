import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Crown, UserCircle, TrendingUp } from 'lucide-react';

export default function RoleSelection() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted flex flex-col items-center justify-center p-4">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-primary text-primary-foreground shadow-lg">
          <TrendingUp className="w-7 h-7" />
        </div>
        <div>
          <h1 className="font-bold text-2xl text-foreground">BilanClair Pro</h1>
          <p className="text-sm text-muted-foreground">Gestion commerciale</p>
        </div>
      </div>

      <h2 className="text-xl font-semibold mb-2 text-foreground">Bienvenue !</h2>
      <p className="text-muted-foreground mb-8 text-center max-w-md">
        Choisissez votre mode d'accès
      </p>

      {/* Uniquement 2 boutons comme demandé */}
      <div className="flex flex-col gap-4 w-full max-w-sm">
        {/* Bouton Connexion Admin */}
        <Button 
          size="lg" 
          className="w-full h-16 text-lg gap-3"
          onClick={() => navigate('/auth?mode=admin')}
        >
          <Crown className="w-6 h-6" />
          Connexion Admin
        </Button>

        {/* Bouton Connexion Employé */}
        <Button 
          variant="outline"
          size="lg" 
          className="w-full h-16 text-lg gap-3"
          onClick={() => navigate('/employee-login')}
        >
          <UserCircle className="w-6 h-6" />
          Connexion Employé
        </Button>
      </div>

      {/* Footer discret */}
      <p className="text-xs text-muted-foreground text-center mt-12">
        © 2024 BilanClair Pro - Gestion commerciale simplifiée
      </p>
    </div>
  );
}
