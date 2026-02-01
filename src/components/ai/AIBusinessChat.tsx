import { useState, useRef, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Send, Sparkles, TrendingUp, Package, Users, Loader2, X, Crown, Settings2 } from 'lucide-react';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { RobotAvatar } from './RobotAvatar';
import { AIPersonalitySelector, getStoredPersonality, AIPersonality } from './AIPersonalitySelector';
import ReactMarkdown from 'react-markdown';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_ACTIONS = [
  { icon: TrendingUp, label: 'Analyser mes ventes', prompt: 'Analyse mes ventes récentes.' },
  { icon: Package, label: 'Optimiser mon stock', prompt: 'Quels produits optimiser?' },
  { icon: Users, label: 'Conseils business', prompt: 'Un conseil business rapide?' },
];

export function AIBusinessChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [personality, setPersonality] = useState<AIPersonality>(getStoredPersonality());
  const [isFirstUse, setIsFirstUse] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { effectivePlan } = useFeatureAccess();

  const isPremium = effectivePlan === 'premium';

  // Check if first use
  useEffect(() => {
    const hasUsedAI = localStorage.getItem('bilanapp_ai_used');
    if (!hasUsedAI && isPremium) {
      setIsFirstUse(true);
    }
  }, [isPremium]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handlePersonalitySelect = (p: AIPersonality) => {
    setPersonality(p);
    if (isFirstUse) {
      localStorage.setItem('bilanapp_ai_used', 'true');
      setIsFirstUse(false);
    }
    setShowSettings(false);
  };

  const streamChat = useCallback(async (userMessage: string) => {
    const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-business-chat`;

    const { supabase } = await import('@/integrations/supabase/client');
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session?.access_token) {
      throw new Error('Vous devez être connecté pour utiliser l\'IA');
    }

    const resp = await fetch(CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        message: userMessage,
        type: 'analyze',
        personality: personality,
        context: { includeData: true },
      }),
    });

    if (!resp.ok) {
      const errorData = await resp.json().catch(() => ({}));
      if (resp.status === 403) {
        throw new Error('Fonctionnalité réservée au plan Premium');
      }
      if (resp.status === 401) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      }
      if (resp.status === 429) {
        throw new Error('Trop de requêtes. Réessayez dans un moment.');
      }
      throw new Error(errorData.error || 'Erreur de communication avec l\'IA');
    }

    if (!resp.body) {
      throw new Error('Pas de réponse du serveur');
    }

    return resp;
  }, [personality]);

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || isLoading) return;

    const userMsg: Message = { role: 'user', content: messageText };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    let assistantContent = '';

    const upsertAssistant = (chunk: string) => {
      assistantContent += chunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === 'assistant') {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantContent } : m));
        }
        return [...prev, { role: 'assistant', content: assistantContent }];
      });
    };

    try {
      const resp = await streamChat(messageText);
      const reader = resp.body!.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }
    } catch (error) {
      console.error('AI chat error:', error);
      toast.error(error instanceof Error ? error.message : 'Erreur de l\'IA');
      setMessages(prev => prev.filter(m => m !== userMsg));
    } finally {
      setIsLoading(false);
    }
  };

  if (!isPremium) {
    return (
      <Card className="border-amber-500/50 bg-gradient-to-br from-amber-500/5 to-orange-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Crown className="w-5 h-5 text-amber-500" />
            Intelligence Artificielle
            <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white">
              Premium
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 space-y-4">
            <RobotAvatar size="lg" className="mx-auto" />
            <div className="space-y-2">
              <h3 className="font-semibold">Débloquez l'IA Business</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Analysez vos ventes et recevez des conseils personnalisés.
              </p>
            </div>
            <div className="text-xs text-muted-foreground">
              Disponible avec le plan Premium (5 000 FCFA/mois)
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <Button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg z-50 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 p-0"
        >
          <RobotAvatar size="sm" className="shadow-none bg-transparent" />
        </Button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 w-[90vw] max-w-md h-[70vh] max-h-[600px] z-50">
          <Card className="h-full flex flex-col shadow-2xl border-amber-500/30">
            <CardHeader className="py-3 px-4 border-b bg-gradient-to-r from-amber-500/10 to-orange-500/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RobotAvatar size="sm" />
                  <div>
                    <CardTitle className="text-sm">Assistant IA</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      Mode: {personality === 'friendly' ? '😊 Sympathique' : 
                             personality === 'coach' ? '🎯 Coach' : 
                             personality === 'strict' ? '📋 Rigoureux' : '🎓 Mentor'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" onClick={() => setShowSettings(!showSettings)}>
                    <Settings2 className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
              {/* Settings panel */}
              {(showSettings || isFirstUse) && (
                <div className="p-3 border-b bg-muted/30">
                  <AIPersonalitySelector 
                    compact={!isFirstUse}
                    onSelect={handlePersonalitySelect}
                    onClose={isFirstUse ? () => {
                      localStorage.setItem('bilanapp_ai_used', 'true');
                      setIsFirstUse(false);
                      setShowSettings(false);
                    } : undefined}
                  />
                </div>
              )}

              <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                {messages.length === 0 && !isFirstUse ? (
                  <div className="space-y-4">
                    <div className="text-center py-4">
                      <RobotAvatar size="lg" className="mx-auto mb-3" animated />
                      <p className="text-sm text-muted-foreground">
                        Comment puis-je vous aider?
                      </p>
                    </div>
                    <div className="space-y-2">
                      {QUICK_ACTIONS.map((action, i) => (
                        <Button
                          key={i}
                          variant="outline"
                          className="w-full justify-start text-left h-auto py-3"
                          onClick={() => sendMessage(action.prompt)}
                          disabled={isLoading}
                        >
                          <action.icon className="w-4 h-4 mr-3 flex-shrink-0 text-amber-500" />
                          <span className="text-sm">{action.label}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : !isFirstUse && (
                  <div className="space-y-4">
                    {messages.map((msg, i) => (
                      <div
                        key={i}
                        className={cn(
                          'flex gap-3',
                          msg.role === 'user' ? 'justify-end' : 'justify-start'
                        )}
                      >
                        {msg.role === 'assistant' && (
                          <RobotAvatar size="sm" className="flex-shrink-0" />
                        )}
                        <div
                          className={cn(
                            'rounded-lg px-3 py-2 max-w-[80%] text-sm',
                            msg.role === 'user'
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted'
                          )}
                        >
                          {msg.role === 'assistant' ? (
                            <div className="prose prose-sm dark:prose-invert max-w-none">
                              <ReactMarkdown>{msg.content}</ReactMarkdown>
                            </div>
                          ) : (
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                          )}
                        </div>
                      </div>
                    ))}
                    {isLoading && (
                      <div className="flex gap-3">
                        <RobotAvatar size="sm" animated />
                        <div className="bg-muted rounded-lg px-3 py-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>

              <div className="p-3 border-t">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendMessage(input);
                  }}
                  className="flex gap-2"
                >
                  <Textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Posez votre question..."
                    className="min-h-[44px] max-h-24 resize-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendMessage(input);
                      }
                    }}
                  />
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!input.trim() || isLoading}
                    className="flex-shrink-0 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
