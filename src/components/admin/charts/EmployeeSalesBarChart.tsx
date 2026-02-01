import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { EmployeeStat } from '@/hooks/useEmployeesStats';
import { formatCurrency } from '@/utils/formatters';

interface Props {
  data: EmployeeStat[];
  dataKey: 'totalRevenue' | 'salesCount' | 'totalProfit';
  title: string;
}

const COLORS = [
  'hsl(var(--primary))',
  'hsl(217, 91%, 60%)',
  'hsl(142, 76%, 45%)',
  'hsl(262, 83%, 58%)',
  'hsl(25, 95%, 53%)',
  'hsl(330, 81%, 60%)',
  'hsl(48, 96%, 50%)',
  'hsl(0, 84%, 60%)',
];

export const EmployeeSalesBarChart: React.FC<Props> = ({ data, dataKey, title }) => {
  const chartData = data
    .filter(d => d[dataKey] > 0)
    .sort((a, b) => b[dataKey] - a[dataKey])
    .slice(0, 10);

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-muted-foreground">
        Aucune donnée disponible
      </div>
    );
  }

  const formatValue = (value: number) => {
    if (dataKey === 'salesCount') return value.toString();
    return formatCurrency(value);
  };

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 80, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis 
          type="number" 
          tickFormatter={formatValue}
          className="text-xs fill-muted-foreground"
        />
        <YAxis 
          type="category" 
          dataKey="employeeName" 
          width={75}
          className="text-xs fill-muted-foreground"
          tick={{ fontSize: 12 }}
        />
        <Tooltip 
          formatter={(value: number) => [formatValue(value), title]}
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            borderRadius: '8px',
            color: 'hsl(var(--foreground))',
          }}
          labelStyle={{ color: 'hsl(var(--foreground))' }}
        />
        <Bar dataKey={dataKey} radius={[0, 4, 4, 0]}>
          {chartData.map((_, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};
