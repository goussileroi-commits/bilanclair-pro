import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { FraisGlobal, TypeFrais } from '@/types';
import { formatMoney } from '@/utils/formatters';
import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PieChartIcon, BarChart3 } from 'lucide-react';

interface ExpenseChartsProps {
  frais: FraisGlobal[];
}

const EXPENSE_COLORS: Record<TypeFrais, string> = {
  transport: 'hsl(217, 91%, 60%)',
  taxes: 'hsl(48, 96%, 50%)',
  divers: 'hsl(262, 83%, 58%)',
  autre: 'hsl(142, 76%, 45%)',
};

const EXPENSE_LABELS: Record<TypeFrais, string> = {
  transport: 'Transport',
  taxes: 'Achats / Taxes',
  divers: 'Numérique',
  autre: 'Matériel',
};

export const ExpenseCharts: React.FC<ExpenseChartsProps> = ({ frais }) => {
  // Données par catégorie
  const categoryData = useMemo(() => {
    const grouped: Record<TypeFrais, number> = {
      transport: 0,
      taxes: 0,
      divers: 0,
      autre: 0,
    };

    frais.forEach((f) => {
      const type = f.type as TypeFrais;
      grouped[type] = (grouped[type] || 0) + f.montant;
    });

    return Object.entries(grouped)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => ({
        name: EXPENSE_LABELS[key as TypeFrais],
        value,
        fill: EXPENSE_COLORS[key as TypeFrais],
      }));
  }, [frais]);

  // Données mensuelles (6 derniers mois)
  const monthlyData = useMemo(() => {
    const months = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const monthDate = subMonths(now, i);
      const monthStart = startOfMonth(monthDate);
      const monthEnd = endOfMonth(monthDate);
      
      const monthName = format(monthDate, 'MMM', { locale: fr });
      
      const total = frais
        .filter((f) => {
          const fraisDate = new Date(f.date);
          return isWithinInterval(fraisDate, { start: monthStart, end: monthEnd });
        })
        .reduce((sum, f) => sum + f.montant, 0);

      months.push({
        month: monthName,
        total,
      });
    }

    return months;
  }, [frais]);

  const chartConfig: ChartConfig = {
    total: {
      label: 'Dépenses',
      color: 'hsl(var(--primary))',
    },
  };

  if (frais.length === 0) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Répartition par catégorie */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <PieChartIcon className="w-4 h-4" />
            Répartition par catégorie
          </CardTitle>
        </CardHeader>
        <CardContent>
          {categoryData.length > 0 ? (
            <ChartContainer config={chartConfig} className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value) => formatMoney(value as number)}
                      />
                    }
                  />
                  <Legend
                    formatter={(value) => <span className="text-xs">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-muted-foreground text-sm">
              Aucune donnée disponible
            </div>
          )}
        </CardContent>
      </Card>

      {/* Évolution mensuelle */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Évolution sur 6 mois
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <XAxis 
                  dataKey="month" 
                  axisLine={false} 
                  tickLine={false}
                  fontSize={11}
                />
                <YAxis 
                  hide 
                  axisLine={false} 
                  tickLine={false}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) => formatMoney(value as number)}
                    />
                  }
                />
                <Bar 
                  dataKey="total" 
                  fill="hsl(var(--primary))" 
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
};
