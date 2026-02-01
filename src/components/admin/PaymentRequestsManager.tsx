import React, { useState, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  CheckCircle, XCircle, Loader2, Clock,
  Image as ImageIcon, ExternalLink, AlertTriangle
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatMoney } from '@/utils/formatters';
import { PLAN_LABELS } from '@/types/subscription';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface PaymentRequest {
  id: string;
  user_id: string;
  user_email: string;
  user_name: string | null;
  business_name: string | null;
  plan: 'free' | 'pro' | 'premium';
  duration_months: number;
  amount_fcfa: number;
  payment_method: string;
  receipt_url: string;
  status: string;
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export function PaymentRequestsManager() {
  const queryClient = useQueryClient();
  const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<string | null>(null);
  const [signedReceiptUrl, setSignedReceiptUrl] = useState<string | null>(null);
  const [isLoadingReceipt, setIsLoadingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  // Extract file path from public URL to get signed URL
  const getSignedUrl = useCallback(async (publicUrl: string) => {
    try {
      setIsLoadingReceipt(true);
      setReceiptError(null);
      
      // Extract the path from the public URL
      // URL format: https://xxx.supabase.co/storage/v1/object/public/payment-receipts/user-id/filename
      const urlParts = publicUrl.split('/payment-receipts/');
      if (urlParts.length < 2) {
        throw new Error('Format d\'URL invalide');
      }
      
      const filePath = urlParts[1]; // e.g., "user-id/filename.jpg"
      
      // Create signed URL (valid for 1 hour)
      const { data, error } = await supabase.storage
        .from('payment-receipts')
        .createSignedUrl(filePath, 3600);
      
      if (error) {
        console.error('Error creating signed URL:', error);
        throw new Error('Impossible de charger l\'image. Vérifiez les permissions.');
      }
      
      setSignedReceiptUrl(data.signedUrl);
      return data.signedUrl;
    } catch (error: any) {
      console.error('Error getting signed URL:', error);
      setReceiptError(error.message || 'Erreur lors du chargement de l\'image');
      return null;
    } finally {
      setIsLoadingReceipt(false);
    }
  }, []);

  const handleViewReceipt = useCallback(async (receiptUrl: string) => {
    setViewingReceipt(receiptUrl);
    setSignedReceiptUrl(null);
    await getSignedUrl(receiptUrl);
  }, [getSignedUrl]);

  // Fetch payment requests
  const { data: requests, isLoading } = useQuery({
    queryKey: ['payment-requests', filter],
    queryFn: async () => {
      let query = supabase
        .from('payment_requests')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as PaymentRequest[];
    },
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const { data, error } = await supabase.rpc('approve_payment_request', {
        _request_id: requestId,
      });
      if (error) throw error;
      const result = data as { success: boolean; error?: string; code?: string; user_email?: string };
      if (!result.success) throw new Error(result.error || 'Unknown error');
      return result;
    },
    onSuccess: async (data) => {
      toast.success(`Paiement validé ! Code: ${data.code}`);
      
      // Send email notification
      await supabase.functions.invoke('notify-payment', {
        body: {
          type: 'approved',
          userEmail: selectedRequest?.user_email,
          userName: selectedRequest?.user_name,
          code: data.code,
          plan: selectedRequest?.plan,
          duration: selectedRequest?.duration_months,
        },
      });

      queryClient.invalidateQueries({ queryKey: ['payment-requests'] });
      setSelectedRequest(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Erreur lors de la validation');
    },
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ requestId, reason }: { requestId: string; reason: string }) => {
      const { data, error } = await supabase.rpc('reject_payment_request', {
        _request_id: requestId,
        _reason: reason,
      });
      if (error) throw error;
      const result = data as { success: boolean; error?: string };
      if (!result.success) throw new Error(result.error || 'Unknown error');
      return result;
    },
    onSuccess: async () => {
      toast.success('Paiement refusé');
      
      // Send email notification
      await supabase.functions.invoke('notify-payment', {
        body: {
          type: 'rejected',
          userEmail: selectedRequest?.user_email,
          userName: selectedRequest?.user_name,
          reason: rejectionReason,
        },
      });

      queryClient.invalidateQueries({ queryKey: ['payment-requests'] });
      setShowRejectDialog(false);
      setSelectedRequest(null);
      setRejectionReason('');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Erreur lors du refus');
    },
  });

  const handleApprove = () => {
    if (!selectedRequest) return;
    approveMutation.mutate(selectedRequest.id);
  };

  const handleReject = () => {
    if (!selectedRequest || !rejectionReason.trim()) {
      toast.error('Veuillez indiquer la raison du refus');
      return;
    }
    rejectMutation.mutate({ requestId: selectedRequest.id, reason: rejectionReason });
  };

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    toast.success('Code copié !');
  };

  const pendingCount = requests?.filter(r => r.status === 'pending').length || 0;

  return (
    <div className="space-y-4">
      {/* Header with stats */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">Demandes de paiement</h3>
          {pendingCount > 0 && (
            <Badge variant="destructive" className="mt-1">
              {pendingCount} en attente
            </Badge>
          )}
        </div>
        
        <div className="flex gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter(f)}
            >
              {f === 'pending' && 'En attente'}
              {f === 'approved' && 'Validées'}
              {f === 'rejected' && 'Refusées'}
              {f === 'all' && 'Toutes'}
            </Button>
          ))}
        </div>
      </div>

      {/* Requests table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : requests && requests.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Méthode</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{request.user_name || 'N/A'}</p>
                        <p className="text-sm text-muted-foreground">{request.user_email}</p>
                        {request.business_name && (
                          <p className="text-xs text-muted-foreground">{request.business_name}</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {PLAN_LABELS[request.plan]} - {request.duration_months} mois
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatMoney(request.amount_fcfa)}
                    </TableCell>
                    <TableCell className="uppercase text-sm">
                      {request.payment_method}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(request.created_at), 'dd MMM yyyy HH:mm', { locale: fr })}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          request.status === 'pending' ? 'secondary' :
                          request.status === 'approved' ? 'default' : 'destructive'
                        }
                        className={cn(
                          request.status === 'approved' && 'bg-success hover:bg-success/90 text-success-foreground'
                        )}
                      >
                        {request.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                        {request.status === 'approved' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {request.status === 'rejected' && <XCircle className="w-3 h-3 mr-1" />}
                        {request.status === 'pending' && 'En attente'}
                        {request.status === 'approved' && 'Validé'}
                        {request.status === 'rejected' && 'Refusé'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleViewReceipt(request.receipt_url)}
                        >
                          <ImageIcon className="w-4 h-4" />
                        </Button>
                        {request.status === 'pending' && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-success hover:text-success hover:bg-success/10"
                              onClick={() => {
                                setSelectedRequest(request);
                                handleApprove();
                              }}
                              disabled={approveMutation.isPending}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => {
                                setSelectedRequest(request);
                                setShowRejectDialog(true);
                              }}
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>Aucune demande {filter !== 'all' ? filter === 'pending' ? 'en attente' : filter === 'approved' ? 'validée' : 'refusée' : ''}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Receipt viewer dialog - using signed URLs for private bucket */}
      <Dialog open={!!viewingReceipt} onOpenChange={() => {
        setViewingReceipt(null);
        setSignedReceiptUrl(null);
        setReceiptError(null);
      }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ImageIcon className="w-5 h-5" />
              Reçu de paiement
            </DialogTitle>
            <DialogDescription>
              Image du reçu envoyée par le client
            </DialogDescription>
          </DialogHeader>
          <div className="relative bg-muted rounded-lg p-2 min-h-[300px] flex items-center justify-center">
            {isLoadingReceipt ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Chargement de l'image...</p>
              </div>
            ) : receiptError ? (
              <div className="flex flex-col items-center gap-3 text-center p-4">
                <AlertTriangle className="w-12 h-12 text-destructive" />
                <p className="font-medium text-destructive">Impossible de charger l'image</p>
                <p className="text-sm text-muted-foreground max-w-md">{receiptError}</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => viewingReceipt && getSignedUrl(viewingReceipt)}
                >
                  Réessayer
                </Button>
              </div>
            ) : signedReceiptUrl ? (
              <img
                src={signedReceiptUrl}
                alt="Reçu de paiement"
                className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-lg"
                onError={() => {
                  setReceiptError('L\'image n\'a pas pu être chargée. Le fichier est peut-être corrompu ou manquant.');
                  setSignedReceiptUrl(null);
                }}
              />
            ) : null}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => {
              setViewingReceipt(null);
              setSignedReceiptUrl(null);
              setReceiptError(null);
            }}>
              Fermer
            </Button>
            {signedReceiptUrl && (
              <Button onClick={() => window.open(signedReceiptUrl, '_blank')}>
                <ExternalLink className="w-4 h-4 mr-2" />
                Ouvrir dans un nouvel onglet
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Refuser le paiement</DialogTitle>
            <DialogDescription>
              Indiquez la raison du refus. Cette information sera envoyée au client.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Ex: Reçu illisible, montant incorrect..."
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={3}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectionReason.trim() || rejectMutation.isPending}
            >
              {rejectMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4 mr-2" />
              )}
              Refuser
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
