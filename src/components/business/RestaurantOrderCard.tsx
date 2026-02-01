import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, CheckCircle2, XCircle, ChefHat } from 'lucide-react';
import { formatMoney, formatTime } from '@/utils/formatters';
import { cn } from '@/lib/utils';

interface OrderItem {
  nom_produit: string;
  quantite_vendue: number;
  prix_vente_unitaire: number;
}

interface Order {
  id: string;
  items: OrderItem[];
  status: 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';
  tableNumber?: number;
  createdAt: string;
  total: number;
}

interface RestaurantOrderCardProps {
  order: Order;
  onStatusChange?: (orderId: string, status: Order['status']) => void;
}

const statusConfig = {
  pending: { label: 'En attente', color: 'bg-yellow-500', icon: Clock },
  preparing: { label: 'En préparation', color: 'bg-blue-500', icon: ChefHat },
  ready: { label: 'Prête', color: 'bg-green-500', icon: CheckCircle2 },
  served: { label: 'Servie', color: 'bg-muted', icon: CheckCircle2 },
  cancelled: { label: 'Annulée', color: 'bg-destructive', icon: XCircle },
};

export const RestaurantOrderCard: React.FC<RestaurantOrderCardProps> = ({
  order,
  onStatusChange,
}) => {
  const config = statusConfig[order.status];
  const StatusIcon = config.icon;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            {order.tableNumber && (
              <Badge variant="outline">Table {order.tableNumber}</Badge>
            )}
            <span className="text-muted-foreground text-sm">
              {formatTime(order.createdAt)}
            </span>
          </CardTitle>
          <Badge className={cn(config.color, 'text-white')}>
            <StatusIcon className="w-3 h-3 mr-1" />
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2">
        <div className="space-y-2">
          {order.items.map((item, index) => (
            <div key={index} className="flex justify-between text-sm">
              <span>
                <span className="font-medium">{item.quantite_vendue}x</span>{' '}
                {item.nom_produit}
              </span>
              <span className="text-muted-foreground">
                {formatMoney(item.prix_vente_unitaire * item.quantite_vendue)}
              </span>
            </div>
          ))}
        </div>
        
        <div className="mt-4 pt-3 border-t flex items-center justify-between">
          <span className="font-bold">{formatMoney(order.total)}</span>
          
          {onStatusChange && order.status !== 'served' && order.status !== 'cancelled' && (
            <div className="flex gap-2">
              {order.status === 'pending' && (
                <Button size="sm" onClick={() => onStatusChange(order.id, 'preparing')}>
                  <ChefHat className="w-4 h-4 mr-1" />
                  Préparer
                </Button>
              )}
              {order.status === 'preparing' && (
                <Button size="sm" onClick={() => onStatusChange(order.id, 'ready')}>
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Prête
                </Button>
              )}
              {order.status === 'ready' && (
                <Button size="sm" onClick={() => onStatusChange(order.id, 'served')}>
                  <CheckCircle2 className="w-4 h-4 mr-1" />
                  Servie
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
