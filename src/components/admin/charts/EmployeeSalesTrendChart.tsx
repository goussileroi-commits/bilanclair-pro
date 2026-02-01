import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { EmployeeSalesByPeriod } from '@/hooks/useEmployeesStats';
import { formatCurrency } from '@/utils/formatters';

interface Props {
  data: EmployeeSalesByPeriod[];
  employeeNames: string[];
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

export const EmployeeSalesTrendChart: React.FC<Props> = ({ data, employeeNames }) => {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-muted-foreground">
        Aucune donnée disponible
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis 
          dataKey="period" 
          className="text-xs fill-muted-foreground"
          tick={{ fontSize: 11 }}
        />
        <YAxis 
          tickFormatter={(value) => formatCurrency(value)}
          className="text-xs fill-muted-foreground"
          tick={{ fontSize: 11 }}
          width={80}
        />
        <Tooltip 
          formatter={(value: number) => formatCurrency(value)}
          contentStyle={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            borderRadius: '8px',
            color: 'hsl(var(--foreground))',
          }}
          labelStyle={{ color: 'hsl(var(--foreground))' }}
        />
        <Legend 
          formatter={(value: string) => (
            <span className="text-sm text-foreground">{value}</span>
          )}
        />
        {employeeNames.map((name, index) => (
          <Line
            key={name}
            type="monotone"
            dataKey={name}
            stroke={COLORS[index % COLORS.length]}
            strokeWidth={2}
            dot={{ r: 4 }}
            activeDot={{ r: 6 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
};
