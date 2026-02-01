import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear, format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';

export type DateFilterType = 'today' | 'week' | 'month' | 'year' | 'custom';

interface DateRange {
  from: Date;
  to: Date;
}

export interface EmployeeStat {
  employeeId: string;
  employeeName: string;
  lastLogin: string | null;
  salesCount: number;
  totalRevenue: number;
  totalProfit: number;
  averageTicket: number;
}

export interface EmployeeSalesByPeriod {
  period: string;
  [employeeName: string]: string | number;
}

export interface EmployeeContribution {
  name: string;
  value: number;
  percentage: number;
}

export const getDateRange = (filter: DateFilterType, customRange?: DateRange): { start: Date; end: Date } => {
  const now = new Date();
  
  switch (filter) {
    case 'today':
      return { start: startOfDay(now), end: endOfDay(now) };
    case 'week':
      return { start: startOfWeek(now, { locale: fr }), end: endOfWeek(now, { locale: fr }) };
    case 'month':
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case 'year':
      return { start: startOfYear(now), end: endOfYear(now) };
    case 'custom':
      if (customRange) {
        return { start: startOfDay(customRange.from), end: endOfDay(customRange.to) };
      }
      return { start: startOfMonth(now), end: endOfMonth(now) };
    default:
      return { start: startOfMonth(now), end: endOfMonth(now) };
  }
};

export const useEmployeesStats = (dateFilter: DateFilterType = 'month', customRange?: DateRange) => {
  const { organization } = useOrganization();
  const { start, end } = getDateRange(dateFilter, customRange);

  const { data, isLoading, error } = useQuery({
    queryKey: ['employees-stats', organization?.id, dateFilter, customRange?.from?.toISOString(), customRange?.to?.toISOString()],
    queryFn: async () => {
      if (!organization?.id) return null;

      // Fetch employees
      const { data: employees, error: employeesError } = await supabase
        .from('employees')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('is_active', true);

      if (employeesError) throw employeesError;

      // Fetch sales with employee info for the date range
      const { data: sales, error: salesError } = await supabase
        .from('ventes')
        .select('*')
        .eq('organization_id', organization.id)
        .not('employee_id', 'is', null)
        .gte('date', format(start, 'yyyy-MM-dd'))
        .lte('date', format(end, 'yyyy-MM-dd'));

      if (salesError) throw salesError;

      // Aggregate stats per employee
      const employeeStats: EmployeeStat[] = (employees || []).map(emp => {
        const employeeSales = (sales || []).filter(s => s.employee_id === emp.id);
        const totalRevenue = employeeSales.reduce((sum, s) => sum + Number(s.chiffre_affaires), 0);
        const totalProfit = employeeSales.reduce((sum, s) => sum + Number(s.benefice_ligne), 0);
        
        return {
          employeeId: emp.id,
          employeeName: emp.name,
          lastLogin: emp.last_login,
          salesCount: employeeSales.length,
          totalRevenue,
          totalProfit,
          averageTicket: employeeSales.length > 0 ? totalRevenue / employeeSales.length : 0,
        };
      });

      // Calculate totals
      const totalRevenue = employeeStats.reduce((sum, e) => sum + e.totalRevenue, 0);
      const totalProfit = employeeStats.reduce((sum, e) => sum + e.totalProfit, 0);
      const totalSales = employeeStats.reduce((sum, e) => sum + e.salesCount, 0);

      // Contribution data for pie chart
      const contributions: EmployeeContribution[] = employeeStats
        .filter(e => e.totalRevenue > 0)
        .map(e => ({
          name: e.employeeName,
          value: e.totalRevenue,
          percentage: totalRevenue > 0 ? (e.totalRevenue / totalRevenue) * 100 : 0,
        }));

      // Sales by period for line chart
      const salesByDate: Record<string, Record<string, number>> = {};
      (sales || []).forEach(sale => {
        const dateKey = sale.date;
        const empName = sale.employee_name || 'Inconnu';
        
        if (!salesByDate[dateKey]) {
          salesByDate[dateKey] = {};
        }
        salesByDate[dateKey][empName] = (salesByDate[dateKey][empName] || 0) + Number(sale.chiffre_affaires);
      });

      const salesTrend: EmployeeSalesByPeriod[] = Object.entries(salesByDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, employeeData]) => ({
          period: format(parseISO(date), 'dd/MM', { locale: fr }),
          ...employeeData,
        }));

      // Find top performer
      const topPerformer = employeeStats.reduce((top, current) => 
        current.totalRevenue > (top?.totalRevenue || 0) ? current : top
      , employeeStats[0]);

      return {
        employees: employeeStats,
        totalRevenue,
        totalProfit,
        totalSales,
        totalEmployees: employees?.length || 0,
        contributions,
        salesTrend,
        topPerformer,
        allSales: sales || [],
      };
    },
    enabled: !!organization?.id,
  });

  return {
    stats: data,
    isLoading,
    error,
  };
};
