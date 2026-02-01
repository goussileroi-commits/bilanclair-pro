import React from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export type DateFilterType = 'today' | 'week' | 'month' | 'year' | 'custom' | 'all';

interface SalesDateFilterProps {
  filterType: DateFilterType;
  customStartDate: Date | undefined;
  customEndDate: Date | undefined;
  onFilterChange: (type: DateFilterType) => void;
  onCustomDateChange: (start: Date | undefined, end: Date | undefined) => void;
}

export function SalesDateFilter({
  filterType,
  customStartDate,
  customEndDate,
  onFilterChange,
  onCustomDateChange
}: SalesDateFilterProps) {
  const filterButtons: { type: DateFilterType; label: string }[] = [
    { type: 'all', label: 'Tout' },
    { type: 'today', label: "Aujourd'hui" },
    { type: 'week', label: '7 jours' },
    { type: 'month', label: 'Ce mois' },
    { type: 'year', label: 'Cette année' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {filterButtons.map(({ type, label }) => (
        <Button
          key={type}
          variant={filterType === type ? 'default' : 'outline'}
          size="sm"
          onClick={() => onFilterChange(type)}
        >
          {label}
        </Button>
      ))}

      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={filterType === 'custom' ? 'default' : 'outline'}
            size="sm"
            className={cn(
              'min-w-[130px]',
              filterType === 'custom' && 'bg-primary'
            )}
          >
            <CalendarIcon className="w-4 h-4 mr-2" />
            {filterType === 'custom' && customStartDate && customEndDate
              ? `${format(customStartDate, 'dd/MM')} - ${format(customEndDate, 'dd/MM')}`
              : 'Personnalisé'}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-4" align="start">
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Date de début</p>
              <Calendar
                mode="single"
                selected={customStartDate}
                onSelect={(date) => {
                  onCustomDateChange(date, customEndDate);
                  if (date) onFilterChange('custom');
                }}
                locale={fr}
                disabled={(date) => date > new Date()}
              />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Date de fin</p>
              <Calendar
                mode="single"
                selected={customEndDate}
                onSelect={(date) => {
                  onCustomDateChange(customStartDate, date);
                  if (date) onFilterChange('custom');
                }}
                locale={fr}
                disabled={(date) => 
                  date > new Date() || 
                  (customStartDate ? date < customStartDate : false)
                }
              />
            </div>
            {(customStartDate || customEndDate) && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  onCustomDateChange(undefined, undefined);
                  onFilterChange('all');
                }}
              >
                <X className="w-4 h-4 mr-2" />
                Réinitialiser
              </Button>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function getDateRange(
  filterType: DateFilterType,
  customStart?: Date,
  customEnd?: Date
): { start: Date | null; end: Date | null } {
  const now = new Date();

  switch (filterType) {
    case 'today':
      return { start: startOfDay(now), end: endOfDay(now) };
    case 'week':
      return { start: startOfDay(subDays(now, 7)), end: endOfDay(now) };
    case 'month':
      return { start: startOfMonth(now), end: endOfMonth(now) };
    case 'year':
      return { start: startOfYear(now), end: endOfYear(now) };
    case 'custom':
      return {
        start: customStart ? startOfDay(customStart) : null,
        end: customEnd ? endOfDay(customEnd) : null
      };
    case 'all':
    default:
      return { start: null, end: null };
  }
}
