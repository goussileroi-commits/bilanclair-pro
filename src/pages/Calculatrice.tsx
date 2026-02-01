import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calculator, Percent, TrendingUp, DollarSign } from 'lucide-react';
import { formatMoney } from '@/utils/formatters';
import { cn } from '@/lib/utils';

export default function Calculatrice() {
  // Calculatrice standard
  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const [newNumber, setNewNumber] = useState(true);

  // Calculatrice commerce
  const [prixAchat, setPrixAchat] = useState('');
  const [margeVoulue, setMargeVoulue] = useState('');
  const [prixVenteCalc, setPrixVenteCalc] = useState('');
  const [coutReel, setCoutReel] = useState('');

  const handleNumber = (num: string) => {
    if (newNumber) {
      setDisplay(num);
      setNewNumber(false);
    } else {
      setDisplay(display === '0' ? num : display + num);
    }
  };

  const handleDecimal = () => {
    if (newNumber) {
      setDisplay('0.');
      setNewNumber(false);
    } else if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleOperation = (op: string) => {
    const current = parseFloat(display);
    
    if (previousValue !== null && operation && !newNumber) {
      const result = calculate(previousValue, current, operation);
      setDisplay(String(result));
      setPreviousValue(result);
    } else {
      setPreviousValue(current);
    }
    
    setOperation(op);
    setNewNumber(true);
  };

  const calculate = (a: number, b: number, op: string): number => {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '×': return a * b;
      case '÷': return b !== 0 ? a / b : 0;
      default: return b;
    }
  };

  const handleEquals = () => {
    if (previousValue !== null && operation) {
      const current = parseFloat(display);
      const result = calculate(previousValue, current, operation);
      setDisplay(String(result));
      setPreviousValue(null);
      setOperation(null);
      setNewNumber(true);
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setPreviousValue(null);
    setOperation(null);
    setNewNumber(true);
  };

  const handlePercent = () => {
    const current = parseFloat(display);
    setDisplay(String(current / 100));
    setNewNumber(true);
  };

  const handlePlusMinus = () => {
    const current = parseFloat(display);
    setDisplay(String(current * -1));
  };

  // Calculs commerce
  const calculerPrixVente = () => {
    const achat = parseFloat(prixAchat) || 0;
    const marge = parseFloat(margeVoulue) || 0;
    const pv = achat * (1 + marge / 100);
    setPrixVenteCalc(pv.toFixed(0));
  };

  const calculerMarge = () => {
    const achat = parseFloat(coutReel) || 0;
    const vente = parseFloat(prixVenteCalc) || 0;
    if (achat > 0) {
      const marge = ((vente - achat) / achat) * 100;
      setMargeVoulue(marge.toFixed(1));
    }
  };

  const beneficeRapide = parseFloat(prixVenteCalc) - parseFloat(prixAchat || coutReel || '0');

  const CalcButton = ({ 
    children, 
    onClick, 
    variant = 'default',
    className 
  }: { 
    children: React.ReactNode; 
    onClick: () => void; 
    variant?: 'default' | 'operation' | 'special' | 'equals';
    className?: string;
  }) => (
    <button
      onClick={onClick}
      className={cn(
        'h-16 text-2xl font-medium rounded-xl transition-all duration-150',
        'active:scale-95 active:opacity-80',
        variant === 'default' && 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        variant === 'operation' && 'bg-primary text-primary-foreground hover:bg-primary/90',
        variant === 'special' && 'bg-muted text-muted-foreground hover:bg-muted/80',
        variant === 'equals' && 'bg-primary text-primary-foreground hover:bg-primary/90',
        className
      )}
    >
      {children}
    </button>
  );

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Calculatrice"
        description="Calculs rapides pour votre commerce"
      />

      <Tabs defaultValue="standard" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="standard">
            <Calculator className="w-4 h-4 mr-2" />
            Standard
          </TabsTrigger>
          <TabsTrigger value="commerce">
            <TrendingUp className="w-4 h-4 mr-2" />
            Commerce
          </TabsTrigger>
        </TabsList>

        {/* Calculatrice Standard */}
        <TabsContent value="standard">
          <Card>
            <CardContent className="p-4">
              {/* Display */}
              <div className="bg-muted rounded-xl p-4 mb-4">
                <div className="text-right">
                  {operation && (
                    <div className="text-sm text-muted-foreground mb-1">
                      {previousValue} {operation}
                    </div>
                  )}
                  <div className="text-4xl font-bold truncate">
                    {parseFloat(display).toLocaleString('fr-FR')}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {formatMoney(parseFloat(display))}
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="grid grid-cols-4 gap-2">
                <CalcButton onClick={handleClear} variant="special">C</CalcButton>
                <CalcButton onClick={handlePlusMinus} variant="special">±</CalcButton>
                <CalcButton onClick={handlePercent} variant="special">%</CalcButton>
                <CalcButton onClick={() => handleOperation('÷')} variant="operation">÷</CalcButton>

                <CalcButton onClick={() => handleNumber('7')}>7</CalcButton>
                <CalcButton onClick={() => handleNumber('8')}>8</CalcButton>
                <CalcButton onClick={() => handleNumber('9')}>9</CalcButton>
                <CalcButton onClick={() => handleOperation('×')} variant="operation">×</CalcButton>

                <CalcButton onClick={() => handleNumber('4')}>4</CalcButton>
                <CalcButton onClick={() => handleNumber('5')}>5</CalcButton>
                <CalcButton onClick={() => handleNumber('6')}>6</CalcButton>
                <CalcButton onClick={() => handleOperation('-')} variant="operation">−</CalcButton>

                <CalcButton onClick={() => handleNumber('1')}>1</CalcButton>
                <CalcButton onClick={() => handleNumber('2')}>2</CalcButton>
                <CalcButton onClick={() => handleNumber('3')}>3</CalcButton>
                <CalcButton onClick={() => handleOperation('+')} variant="operation">+</CalcButton>

                <CalcButton onClick={() => handleNumber('0')} className="col-span-2">0</CalcButton>
                <CalcButton onClick={handleDecimal}>.</CalcButton>
                <CalcButton onClick={handleEquals} variant="equals">=</CalcButton>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Calculatrice Commerce */}
        <TabsContent value="commerce" className="space-y-6">
          {/* Prix de vente conseillé */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-primary" />
                Prix de vente conseillé
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prixAchat">Prix d'achat (FCFA)</Label>
                  <Input
                    id="prixAchat"
                    type="number"
                    value={prixAchat}
                    onChange={(e) => setPrixAchat(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="marge">Marge souhaitée (%)</Label>
                  <Input
                    id="marge"
                    type="number"
                    value={margeVoulue}
                    onChange={(e) => setMargeVoulue(e.target.value)}
                    placeholder="20"
                  />
                </div>
              </div>
              
              <Button onClick={calculerPrixVente} className="w-full">
                <Percent className="w-4 h-4 mr-2" />
                Calculer le prix de vente
              </Button>

              {prixVenteCalc && (
                <div className="rounded-lg bg-primary/10 p-4 text-center">
                  <p className="text-sm text-muted-foreground mb-1">Prix de vente conseillé</p>
                  <p className="text-3xl font-bold text-primary">
                    {formatMoney(parseFloat(prixVenteCalc))}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Calcul de marge */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Calcul de marge
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cout">Coût réel (FCFA)</Label>
                  <Input
                    id="cout"
                    type="number"
                    value={coutReel}
                    onChange={(e) => setCoutReel(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vente">Prix de vente (FCFA)</Label>
                  <Input
                    id="vente"
                    type="number"
                    value={prixVenteCalc}
                    onChange={(e) => setPrixVenteCalc(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <Button onClick={calculerMarge} className="w-full" variant="outline">
                Calculer la marge
              </Button>

              {margeVoulue && coutReel && prixVenteCalc && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-lg bg-muted p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Marge</p>
                    <p className={cn(
                      'text-2xl font-bold',
                      parseFloat(margeVoulue) >= 0 ? 'text-success' : 'text-danger'
                    )}>
                      {margeVoulue}%
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-1">Bénéfice</p>
                    <p className={cn(
                      'text-2xl font-bold',
                      parseFloat(prixVenteCalc) - parseFloat(coutReel) >= 0 ? 'text-success' : 'text-danger'
                    )}>
                      {formatMoney(parseFloat(prixVenteCalc) - parseFloat(coutReel))}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
