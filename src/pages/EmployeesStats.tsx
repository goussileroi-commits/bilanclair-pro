import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Users, TrendingUp, DollarSign, ShoppingCart, Trophy, Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { useEmployeesStats, DateFilterType, getDateRange } from '@/hooks/useEmployeesStats';
import { EmployeeSalesBarChart } from '@/components/admin/charts/EmployeeSalesBarChart';
import { EmployeeContributionPieChart } from '@/components/admin/charts/EmployeeContributionPieChart';
import { EmployeeSalesTrendChart } from '@/components/admin/charts/EmployeeSalesTrendChart';
import { FeatureGate } from '@/components/subscription/FeatureGate';
import { formatCurrency } from '@/utils/formatters';
import { format, formatDistanceToNow, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { DateRange } from 'react-day-picker';

const dateFilterOptions: { value: DateFilterType; label: string }[] = [
  { value: 'today', label: "Aujourd'hui" },
  { value: 'week', label: 'Cette semaine' },
  { value: 'month', label: 'Ce mois' },
  { value: 'year', label: 'Cette année' },
  { value: 'custom', label: 'Personnalisé' },
];

function EmployeesStatsContent() {
  const [dateFilter, setDateFilter] = useState<DateFilterType>('month');
  const [customRange, setCustomRange] = useState<DateRange | undefined>();
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);

  const { stats, isLoading } = useEmployeesStats(
    dateFilter, 
    customRange?.from && customRange?.to 
      ? { from: customRange.from, to: customRange.to } 
      : undefined
  );

  const handleDateFilterChange = (filter: DateFilterType) => {
    setDateFilter(filter);
    if (filter === 'custom') {
      setShowCustomPicker(true);
    }
  };

  const handleCustomRangeSelect = (range: DateRange | undefined) => {
    setCustomRange(range);
    if (range?.from && range?.to) {
      setShowCustomPicker(false);
    }
  };

  const selectedEmployeeData = stats?.employees.find(e => e.employeeId === selectedEmployee);
  const selectedEmployeeSales = stats?.allSales.filter(s => s.employee_id === selectedEmployee) || [];

  const employeeNames = stats?.employees.filter(e => e.salesCount > 0).map(e => e.employeeName) || [];

  if (isLoading) {
    return (
      <div className="animate-fade-in">
        <PageHeader title="Performance Employés" description="Statistiques et graphiques des ventes par employé" />
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Performance Employés"
        description="Statistiques et graphiques des ventes par employé"
      />

      {/* Date Filter */}
      <div className="mb-6 flex flex-wrap gap-2">
        {dateFilterOptions.map(option => (
          <Button
            key={option.value}
            variant={dateFilter === option.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleDateFilterChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
        
        {dateFilter === 'custom' && (
          <Popover open={showCustomPicker} onOpenChange={setShowCustomPicker}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="ml-2">
                <CalendarIcon className="w-4 h-4 mr-2" />
                {customRange?.from && customRange?.to
                  ? `${format(customRange.from, 'dd/MM/yy')} - ${format(customRange.to, 'dd/MM/yy')}`
                  : 'Sélectionner'}
                <ChevronDown className="w-4 h-4 ml-2" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={customRange}
                onSelect={handleCustomRangeSelect}
                numberOfMonths={2}
                locale={fr}
              />
            </PopoverContent>
          </Popover>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.totalEmployees || 0}</p>
                <p className="text-xs text-muted-foreground">Employés actifs</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <DollarSign className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{formatCurrency(stats?.totalRevenue || 0)}</p>
                <p className="text-xs text-muted-foreground">CA Total</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <ShoppingCart className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.totalSales || 0}</p>
                <p className="text-xs text-muted-foreground">Ventes totales</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-yellow-500/10">
                <Trophy className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-lg font-bold truncate max-w-[120px]">
                  {stats?.topPerformer?.employeeName || '-'}
                </p>
                <p className="text-xs text-muted-foreground">Meilleur vendeur</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">CA par employé</CardTitle>
            <CardDescription>Comparaison du chiffre d'affaires</CardDescription>
          </CardHeader>
          <CardContent>
            <EmployeeSalesBarChart 
              data={stats?.employees || []} 
              dataKey="totalRevenue" 
              title="CA"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Répartition du CA</CardTitle>
            <CardDescription>Contribution de chaque employé</CardDescription>
          </CardHeader>
          <CardContent>
            <EmployeeContributionPieChart data={stats?.contributions || []} />
          </CardContent>
        </Card>
      </div>

      {/* Trend Chart */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Évolution des ventes</CardTitle>
          <CardDescription>Tendance par employé sur la période</CardDescription>
        </CardHeader>
        <CardContent>
          <EmployeeSalesTrendChart 
            data={stats?.salesTrend || []} 
            employeeNames={employeeNames}
          />
        </CardContent>
      </Card>

      {/* Employees Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Détail par employé</CardTitle>
          <CardDescription>Cliquez sur un employé pour voir son historique</CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.employees && stats.employees.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employé</TableHead>
                  <TableHead className="text-right">Ventes</TableHead>
                  <TableHead className="text-right">CA</TableHead>
                  <TableHead className="text-right">Bénéfice</TableHead>
                  <TableHead className="text-right hidden md:table-cell">Ticket moyen</TableHead>
                  <TableHead className="hidden md:table-cell">Dernière activité</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.employees
                  .sort((a, b) => b.totalRevenue - a.totalRevenue)
                  .map((emp, index) => (
                    <TableRow 
                      key={emp.employeeId}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedEmployee(emp.employeeId)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {index === 0 && stats.employees.length > 1 && emp.totalRevenue > 0 && (
                            <Trophy className="w-4 h-4 text-yellow-500" />
                          )}
                          <span className="font-medium">{emp.employeeName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary">{emp.salesCount}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(emp.totalRevenue)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={cn(
                          emp.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'
                        )}>
                          {formatCurrency(emp.totalProfit)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right hidden md:table-cell">
                        {formatCurrency(emp.averageTicket)}
                      </TableCell>
                      <TableCell className="text-muted-foreground hidden md:table-cell">
                        {emp.lastLogin 
                          ? formatDistanceToNow(parseISO(emp.lastLogin), { addSuffix: true, locale: fr })
                          : 'Jamais'
                        }
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Aucun employé enregistré
            </div>
          )}
        </CardContent>
      </Card>

      {/* Employee Detail Dialog */}
      <Dialog open={!!selectedEmployee} onOpenChange={() => setSelectedEmployee(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Ventes de {selectedEmployeeData?.employeeName}
            </DialogTitle>
          </DialogHeader>
          
          {selectedEmployeeData && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-3 bg-muted rounded-lg">
                  <p className="text-2xl font-bold">{selectedEmployeeData.salesCount}</p>
                  <p className="text-xs text-muted-foreground">Ventes</p>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <p className="text-2xl font-bold">{formatCurrency(selectedEmployeeData.totalRevenue)}</p>
                  <p className="text-xs text-muted-foreground">CA</p>
                </div>
                <div className="text-center p-3 bg-muted rounded-lg">
                  <p className={cn(
                    "text-2xl font-bold",
                    selectedEmployeeData.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'
                  )}>
                    {formatCurrency(selectedEmployeeData.totalProfit)}
                  </p>
                  <p className="text-xs text-muted-foreground">Bénéfice</p>
                </div>
              </div>

              {/* Sales List */}
              {selectedEmployeeSales.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead className="text-right">Qté</TableHead>
                      <TableHead className="text-right">CA</TableHead>
                      <TableHead className="text-right">Bénéfice</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedEmployeeSales
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .slice(0, 20)
                      .map(sale => (
                        <TableRow key={sale.id}>
                          <TableCell className="text-muted-foreground">
                            {format(parseISO(sale.date), 'dd/MM/yy', { locale: fr })}
                          </TableCell>
                          <TableCell className="font-medium">{sale.nom_produit}</TableCell>
                          <TableCell className="text-right">{sale.quantite_vendue}</TableCell>
                          <TableCell className="text-right">{formatCurrency(Number(sale.chiffre_affaires))}</TableCell>
                          <TableCell className={cn(
                            "text-right",
                            Number(sale.benefice_ligne) >= 0 ? 'text-green-600' : 'text-red-600'
                          )}>
                            {formatCurrency(Number(sale.benefice_ligne))}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  Aucune vente sur cette période
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Wrapper avec FeatureGate
export default function EmployeesStats() {
  return (
    <FeatureGate feature="employees">
      <EmployeesStatsContent />
    </FeatureGate>
  );
}
