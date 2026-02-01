import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { WHATSAPP_URL, getWhatsAppUrl, WHATSAPP_MESSAGES } from '@/lib/constants';
import { cn } from '@/lib/utils';

interface WhatsAppContactButtonProps {
  className?: string;
  variant?: 'default' | 'compact' | 'outline';
  message?: string;
}

export function WhatsAppContactButton({ 
  className,
  variant = 'default',
  message 
}: WhatsAppContactButtonProps) {
  // Utiliser le message fourni ou le message par défaut
  const url = message ? getWhatsAppUrl(message) : WHATSAPP_URL;

  const handleClick = () => {
    window.open(url, '_blank');
  };

  if (variant === 'compact') {
    return (
      <Button
        onClick={handleClick}
        size="sm"
        className={cn("bg-green-600 hover:bg-green-700", className)}
      >
        <MessageCircle className="w-4 h-4 mr-1" />
        Contact
      </Button>
    );
  }

  if (variant === 'outline') {
    return (
      <Button
        onClick={handleClick}
        variant="outline"
        className={cn("border-green-600 text-green-600 hover:bg-green-50 hover:text-green-700", className)}
      >
        <MessageCircle className="w-4 h-4 mr-2" />
        Discuter sur WhatsApp
      </Button>
    );
  }

  return (
    <Button
      onClick={handleClick}
      className={cn("bg-green-600 hover:bg-green-700", className)}
    >
      <MessageCircle className="w-4 h-4 mr-2" />
      Discuter avec le propriétaire
    </Button>
  );
}
