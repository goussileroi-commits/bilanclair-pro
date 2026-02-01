import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Users, ShoppingCart, TrendingUp, Calendar, ChevronRight, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { formatMoney, formatDate } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { EmployeeDeleteDialog } from './EmployeeDeleteDialog';

interface Employee {
  id: string;
  name: string;
  created_at: string;
  last_login: string | null;
  is_active: boolean;
}

interface EmployeeSalesStats {
  total_sales: number;
  total_revenue: number;
  total_profit: number;
}

export function EmployeesList() {
  const { organization } = useOrganization();
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] = useState<Employee | null>(null);

  // Fetch employees
  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees-list', organization?.id],
    queryFn: async () => {
      if (!organization?.id) return [];
      
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('organization_id', organization.id)
        .order('name');
      
      if (error) throw error;
      return data as Employee[];
    },
    enabled: !!organization?.id,
  });

  // Fetch sales stats for selected employee
  const { data: employeeSales = [], isLoading: isLoadingSales } = useQuery({
    queryKey: ['employee-sales-detail', selectedEmployee?.id],
    queryFn: async () => {
      if (!selectedEmployee?.id) return [];
      
      const { data, error } = await supabase
        .from('ventes')
        .select('*')
        .eq('employee_id', selectedEmployee.id)
        .order('date', { ascending: false })
        .order('heure', { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!selectedEmployee?.id,
  });

  // Calculate stats
  const employeeStats: EmployeeSalesStats | null = selectedEmployee ? {
    total_sales: employeeSales.length,
    total_revenue: employeeSales.reduce((sum, v) => sum + v.chiffre_affaires, 0),
    total_profit: employeeSales.reduce((sum, v) => sum + v.benefice_ligne, 0),
  } : null;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (employees.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-8 text-center">
          <Users className="w-12 h-12 text-muted-foreground mb-4" />
          <h3 className="font-semibold mb-1">Aucun employé</h3>
          <p className="text-sm text-muted-foreground">
            Les employés apparaîtront ici après leur première connexion
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="w-4 h-4" />
            Employés ({employees.length})
          </CardTitle>
          <CardDescription>
            Cliquez sur un employé pour voir ses ventes
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {employees.map((employee) => (
            <div
              key={employee.id}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
            >
              <button
                onClick={() => setSelectedEmployee(employee)}
                className="flex-1 text-left"
              >
                <p className="font-medium">{employee.name}</p>
                <p className="text-xs text-muted-foreground">
                  {employee.last_login 
                    ? `Dernière connexion: ${formatDate(employee.last_login.split('T')[0])}`
                    : 'Jamais connecté'}
                </p>
              </button>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEmployeeToDelete(employee);
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Employee Detail Dialog */}
      <Dialog open={!!selectedEmployee} onOpenChange={() => setSelectedEmployee(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              {selectedEmployee?.name}
            </DialogTitle>
            <DialogDescription>
              Statistiques et historique des ventes
            </DialogDescription>
          </DialogHeader>

          {isLoadingSales ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-muted text-center">
                  <ShoppingCart className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
                  <p className="text-lg font-bold">{employeeStats?.total_sales || 0}</p>
                  <p className="text-xs text-muted-foreground">Ventes</p>
                </div>
                <div className="p-3 rounded-lg bg-muted text-center">
                  <TrendingUp className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
                  <p className="text-lg font-bold">{formatMoney(employeeStats?.total_revenue || 0)}</p>
                  <p className="text-xs text-muted-foreground">CA Total</p>
                </div>
                <div className="p-3 rounded-lg bg-muted text-center">
                  <Calendar className="w-4 h-4 mx-auto mb-1 text-muted-foreground" />
                  <p className={cn(
                    'text-lg font-bold',
                    (employeeStats?.total_profit || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                  )}>
                    {formatMoney(employeeStats?.total_profit || 0)}
                  </p>
                  <p className="text-xs text-muted-foreground">Bénéfice</p>
                </div>
              </div>

              {/* Sales list */}
              <div className="space-y-2">
                <h4 className="font-medium text-sm">Historique des ventes</h4>
                {employeeSales.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Aucune vente enregistrée
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {employeeSales.map((sale) => (
                      <div key={sale.id} className="flex items-center justify-between p-2 rounded bg-muted/50 text-sm">
                        <div>
                          <p className="font-medium">{sale.nom_produit}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(sale.date)} - x{sale.quantite_vendue}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">{formatMoney(sale.chiffre_affaires)}</p>
                          <p className={cn(
                            'text-xs',
                            sale.benefice_ligne >= 0 ? 'text-green-600' : 'text-red-600'
                          )}>
                            {sale.benefice_ligne >= 0 ? '+' : ''}{formatMoney(sale.benefice_ligne)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Employee Dialog */}
      <EmployeeDeleteDialog
        employee={employeeToDelete}
        open={!!employeeToDelete}
        onOpenChange={(open) => {
          if (!open) setEmployeeToDelete(null);
        }}
      />
    </>
  );
}
