import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Smile, Target, Award, MessageSquare, Sparkles } from 'lucide-react';

export type AIPersonality = 'friendly' | 'coach' | 'strict' | 'mentor';

interface PersonalityOption {
  id: AIPersonality;
  name: string;
  description: string;
  icon: typeof Smile;
  color: string;
}

const PERSONALITIES: PersonalityOption[] = [
  {
    id: 'friendly',
    name: 'Sympathique',
    description: 'Chaleureux, encourageant et positif',
    icon: Smile,
    color: 'bg-green-500',
  },
  {
    id: 'coach',
    name: 'Coach',
    description: 'Motivant, orienté objectifs et action',
    icon: Target,
    color: 'bg-blue-500',
  },
  {
    id: 'strict',
    name: 'Rigoureux',
    description: 'Direct, précis et sans détour',
    icon: Award,
    color: 'bg-purple-500',
  },
  {
    id: 'mentor',
    name: 'Mentor',
    description: 'Guide sage, conseil stratégique',
    icon: MessageSquare,
    color: 'bg-amber-500',
  },
];

const STORAGE_KEY = 'bilanapp_ai_personality';

export function getStoredPersonality(): AIPersonality {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && ['friendly', 'coach', 'strict', 'mentor'].includes(stored)) {
      return stored as AIPersonality;
    }
  } catch {
    // Fallback
  }
  return 'friendly';
}

export function setStoredPersonality(personality: AIPersonality) {
  localStorage.setItem(STORAGE_KEY, personality);
}

interface AIPersonalitySelectorProps {
  onSelect?: (personality: AIPersonality) => void;
  onClose?: () => void;
  compact?: boolean;
}

export function AIPersonalitySelector({ onSelect, onClose, compact = false }: AIPersonalitySelectorProps) {
  const [selected, setSelected] = useState<AIPersonality>(getStoredPersonality());

  const handleSelect = (personality: AIPersonality) => {
    setSelected(personality);
    setStoredPersonality(personality);
    onSelect?.(personality);
  };

  if (compact) {
    return (
      <div className="flex flex-wrap gap-2">
        {PERSONALITIES.map((p) => (
          <Button
            key={p.id}
            variant={selected === p.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSelect(p.id)}
            className="gap-1"
          >
            <p.icon className="w-3 h-3" />
            {p.name}
          </Button>
        ))}
      </div>
    );
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Sparkles className="w-5 h-5 text-amber-500" />
          Personnalité de l'Assistant
        </CardTitle>
        <CardDescription>
          Choisissez comment votre assistant IA doit communiquer avec vous
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {PERSONALITIES.map((p) => (
            <button
              key={p.id}
              onClick={() => handleSelect(p.id)}
              className={cn(
                'p-3 rounded-lg border-2 text-left transition-all',
                selected === p.id
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:border-primary/50'
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <div className={cn('w-8 h-8 rounded-full flex items-center justify-center', p.color)}>
                  <p.icon className="w-4 h-4 text-white" />
                </div>
                <span className="font-semibold text-sm">{p.name}</span>
              </div>
              <p className="text-xs text-muted-foreground">{p.description}</p>
            </button>
          ))}
        </div>
        
        {onClose && (
          <Button onClick={onClose} className="w-full mt-4">
            Confirmer
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
