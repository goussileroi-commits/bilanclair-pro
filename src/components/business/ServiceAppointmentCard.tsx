import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, User, CheckCircle2, XCircle, Phone } from 'lucide-react';
import { formatMoney, formatDate, formatTime } from '@/utils/formatters';
import { cn } from '@/lib/utils';

interface Appointment {
  id: string;
  clientName: string;
  clientPhone?: string;
  serviceName: string;
  date: string;
  time: string;
  duration: number; // en minutes
  price: number;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
}

interface ServiceAppointmentCardProps {
  appointment: Appointment;
  onStatusChange?: (appointmentId: string, status: Appointment['status']) => void;
  compact?: boolean;
}

const statusConfig = {
  scheduled: { label: 'Planifié', color: 'bg-blue-500', textColor: 'text-blue-500' },
  in_progress: { label: 'En cours', color: 'bg-yellow-500', textColor: 'text-yellow-500' },
  completed: { label: 'Terminé', color: 'bg-green-500', textColor: 'text-green-500' },
  cancelled: { label: 'Annulé', color: 'bg-muted', textColor: 'text-muted-foreground' },
  no_show: { label: 'Absent', color: 'bg-destructive', textColor: 'text-destructive' },
};

export const ServiceAppointmentCard: React.FC<ServiceAppointmentCardProps> = ({
  appointment,
  onStatusChange,
  compact = false,
}) => {
  const config = statusConfig[appointment.status];

  const formatDuration = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h${mins}` : `${hours}h`;
  };

  if (compact) {
    return (
      <div className="flex items-center justify-between p-3 border rounded-lg">
        <div className="flex items-center gap-3">
          <div className={cn('w-2 h-10 rounded-full', config.color)} />
          <div>
            <p className="font-medium">{appointment.time} - {appointment.clientName}</p>
            <p className="text-sm text-muted-foreground">{appointment.serviceName}</p>
          </div>
        </div>
        <Badge variant="outline">{formatDuration(appointment.duration)}</Badge>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-4 h-4 text-muted-foreground" />
            {formatDate(appointment.date)}
            <span className="text-muted-foreground font-normal">à</span>
            {appointment.time}
          </CardTitle>
          <Badge className={cn(config.color, 'text-white')}>
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2">
        <div className="space-y-3">
          {/* Client info */}
          <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="font-medium">{appointment.clientName}</p>
              {appointment.clientPhone && (
                <a 
                  href={`tel:${appointment.clientPhone}`}
                  className="text-sm text-primary flex items-center gap-1"
                >
                  <Phone className="w-3 h-3" />
                  {appointment.clientPhone}
                </a>
              )}
            </div>
          </div>

          {/* Service info */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Prestation</p>
              <p className="font-medium">{appointment.serviceName}</p>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="w-3 h-3" />
                {formatDuration(appointment.duration)}
              </div>
              <p className="font-bold text-primary">{formatMoney(appointment.price)}</p>
            </div>
          </div>

          {/* Actions */}
          {onStatusChange && appointment.status === 'scheduled' && (
            <div className="flex gap-2 pt-2 border-t">
              <Button 
                size="sm" 
                className="flex-1"
                onClick={() => onStatusChange(appointment.id, 'in_progress')}
              >
                Commencer
              </Button>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => onStatusChange(appointment.id, 'no_show')}
              >
                <XCircle className="w-4 h-4" />
              </Button>
            </div>
          )}
          
          {onStatusChange && appointment.status === 'in_progress' && (
            <div className="pt-2 border-t">
              <Button 
                size="sm" 
                className="w-full"
                onClick={() => onStatusChange(appointment.id, 'completed')}
              >
                <CheckCircle2 className="w-4 h-4 mr-1" />
                Terminer
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
