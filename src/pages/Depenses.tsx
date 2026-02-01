import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, Wallet, TrendingDown, TrendingUp, Trash2, 
  Loader2, Receipt, Truck, 
  ShoppingBag, Smartphone, Package
} from 'lucide-react';
import { useExpenses, useSales } from '@/hooks/useOrganizationData';
import { formatMoney } from '@/utils/formatters';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { fr } from 'date-fns/locale';
import { FeatureGate } from '@/components/subscription/FeatureGate';
import { ExpenseCharts } from '@/components/expenses/ExpenseCharts';
import { TypeFrais } from '@/types';
import { cn } from '@/lib/utils';

const EXPENSE_TYPES: { value: TypeFrais; label: string; icon: React.ElementType; color: string }[] = [
  { value: 'transport', label: 'Transport', icon: Truck, color: 'bg-blue-500' },
  { value: 'taxes', label: 'Achats / Taxes', icon: ShoppingBag, color: 'bg-amber-500' },
  { value: 'divers', label: 'Numérique', icon: Smartphone, color: 'bg-purple-500' },
  { value: 'autre', label: 'Matériel', icon: Package, color: 'bg-green-500' },
];

const getExpenseType = (type: TypeFrais) => {
  return EXPENSE_TYPES.find(t => t.value === type) || EXPENSE_TYPES[3];
};

export default function Depenses() {
  const { data: frais, isLoading, createMutation, deleteMutation } = useExpenses();
  const { data: ventes } = useSales();
  
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    montant: '',
    type: 'divers' as TypeFrais,
    date: format(new Date(), 'yyyy-MM-dd'),
  });

  // Calculer les statistiques du portefeuille
  const walletStats = useMemo(() => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    // Bénéfices totaux du mois (ventes)
    const monthlyBenefice = ventes
      ?.filter(v => {
        const venteDate = new Date(v.date);
        return isWithinInterval(venteDate, { start: monthStart, end: monthEnd });
      })
      .reduce((sum, v) => sum + v.benefice_ligne, 0) || 0;

    // Dépenses totales du mois
    const monthlyExpenses = frais
      ?.filter(f => {
        const fraisDate = new Date(f.date);
        return isWithinInterval(fraisDate, { start: monthStart, end: monthEnd });
      })
      .reduce((sum, f) => sum + f.montant, 0) || 0;

    // Bénéfices totaux (all time)
    const totalBenefice = ventes?.reduce((sum, v) => sum + v.benefice_ligne, 0) || 0;

    // Dépenses totales (all time)
    const totalExpenses = frais?.reduce((sum, f) => sum + f.montant, 0) || 0;

    // Portefeuille réel
    const realBalance = totalBenefice - totalExpenses;
    const monthlyBalance = monthlyBenefice - monthlyExpenses;

    return {
      totalBenefice,
      totalExpenses,
      realBalance,
      monthlyBenefice,
      monthlyExpenses,
      monthlyBalance,
    };
  }, [ventes, frais]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.description.trim()) {
      toast.error('Veuillez entrer une description');
      return;
    }
    
    const montant = parseFloat(formData.montant);
    if (isNaN(montant) || montant <= 0) {
      toast.error('Veuillez entrer un montant valide');
      return;
    }

    try {
      await createMutation.mutateAsync({
        description: formData.description,
        montant,
        type: formData.type,
        date: formData.date,
      });

      setFormData({
        description: '',
        montant: '',
        type: 'divers',
        date: format(new Date(), 'yyyy-MM-dd'),
      });
      setIsAdding(false);
    } catch (error) {
      console.error('Error creating expense:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Supprimer cette dépense ?')) {
      await deleteMutation.mutateAsync(id);
    }
  };

  return (
    <FeatureGate feature="products">
      <div className="space-y-6 pb-20">
        <PageHeader
          title="Dépenses"
          description="Gérez vos dépenses et suivez votre portefeuille en temps réel"
        />

        {/* Portefeuille - Stats principales */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-green-500/20 to-green-600/10 border-green-500/30">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Bénéfices totaux</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatMoney(walletStats.totalBenefice)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Ce mois: {formatMoney(walletStats.monthlyBenefice)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-500/20 to-red-600/10 border-red-500/30">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total dépenses</p>
                  <p className="text-2xl font-bold text-red-600">
                    -{formatMoney(walletStats.totalExpenses)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Ce mois: -{formatMoney(walletStats.monthlyExpenses)}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                  <TrendingDown className="w-6 h-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={cn(
            "bg-gradient-to-br border-2",
            walletStats.realBalance >= 0 
              ? "from-primary/20 to-primary/10 border-primary/50" 
              : "from-red-500/20 to-red-600/10 border-red-500/50"
          )}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Portefeuille réel</p>
                  <p className={cn(
                    "text-2xl font-bold",
                    walletStats.realBalance >= 0 ? "text-primary" : "text-red-600"
                  )}>
                    {formatMoney(walletStats.realBalance)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Bénéfice net après dépenses
                  </p>
                </div>
                <div className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center",
                  walletStats.realBalance >= 0 ? "bg-primary/20" : "bg-red-500/20"
                )}>
                  <Wallet className={cn(
                    "w-6 h-6",
                    walletStats.realBalance >= 0 ? "text-primary" : "text-red-600"
                  )} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Graphiques */}
        {frais && frais.length > 0 && <ExpenseCharts frais={frais} />}

        {/* Bouton Ajouter */}
        <div className="flex justify-end">
          <Button onClick={() => setIsAdding(!isAdding)} size="lg">
            <Plus className="w-5 h-5 mr-2" />
            Nouvelle dépense
          </Button>
        </div>

        {/* Formulaire d'ajout */}
        {isAdding && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="w-5 h-5" />
                Ajouter une dépense
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="description">Nom / Description</Label>
                    <Input
                      id="description"
                      placeholder="Ex: Achat carburant moto"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="type">Motif</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(v) => setFormData(prev => ({ ...prev, type: v as TypeFrais }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPENSE_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            <div className="flex items-center gap-2">
                              <type.icon className="w-4 h-4" />
                              {type.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="montant">Montant (FCFA)</Label>
                    <Input
                      id="montant"
                      type="number"
                      placeholder="Ex: 5000"
                      value={formData.montant}
                      onChange={(e) => setFormData(prev => ({ ...prev, montant: e.target.value }))}
                      required
                      min="0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setIsAdding(false)}>
                    Annuler
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enregistrement...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Enregistrer
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Liste des dépenses */}
        <Card>
          <CardHeader>
            <CardTitle>Historique des dépenses</CardTitle>
            <CardDescription>
              {frais?.length || 0} dépense(s) enregistrée(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            ) : frais && frais.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead>Motif</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Montant</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {frais.map((expense) => {
                      const expenseType = getExpenseType(expense.type);
                      const Icon = expenseType.icon;
                      return (
                        <TableRow key={expense.id}>
                          <TableCell className="font-medium">
                            {expense.description}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="gap-1">
                              <Icon className="w-3 h-3" />
                              {expenseType.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {format(new Date(expense.date), 'dd MMM yyyy', { locale: fr })}
                          </TableCell>
                          <TableCell className="text-right font-semibold text-red-600">
                            -{formatMoney(expense.montant)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(expense.id)}
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="w-4 h-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Aucune dépense enregistrée</p>
                <p className="text-sm">Cliquez sur "Nouvelle dépense" pour commencer</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </FeatureGate>
  );
}
