import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { escrowService, EscrowStatus as EscrowStatusEnum, type EscrowData } from '@/lib/escrow';
import { Shield, Clock, CheckCircle, XCircle, ExternalLink } from 'lucide-react';

interface EscrowStatusProps {
  gigIds: number[];
  userRole: 'client' | 'freelancer';
  userAddress: string;
}

export function EscrowStatus({ gigIds, userRole, userAddress }: EscrowStatusProps) {
  const [escrows, setEscrows] = useState<EscrowData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEscrows();
    
    // Set up event listeners for real-time updates
    escrowService.onEscrowCreated((gigId, client, freelancer, amount, gigTitle) => {
      if (gigIds.includes(gigId)) {
        loadEscrows();
      }
    });

    escrowService.onEscrowReleased((gigId, freelancer, amount) => {
      if (gigIds.includes(gigId)) {
        loadEscrows();
      }
    });

    escrowService.onEscrowRefunded((gigId, client, amount) => {
      if (gigIds.includes(gigId)) {
        loadEscrows();
      }
    });

    return () => {
      escrowService.removeAllListeners();
    };
  }, [gigIds]);

  const loadEscrows = async () => {
    setLoading(true);
    try {
      const escrowPromises = gigIds.map(gigId => escrowService.getEscrow(gigId));
      const escrowResults = await Promise.all(escrowPromises);
      const validEscrows = escrowResults.filter((escrow): escrow is EscrowData => escrow !== null);
      setEscrows(validEscrows);
    } catch (error) {
      console.error('Error loading escrows:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: EscrowStatusEnum) => {
    switch (status) {
      case EscrowStatusEnum.Pending:
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case EscrowStatusEnum.Active:
        return <Shield className="h-4 w-4 text-blue-600" />;
      case EscrowStatusEnum.Completed:
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case EscrowStatusEnum.Cancelled:
        return <XCircle className="h-4 w-4 text-red-600" />;
      default:
        return <Shield className="h-4 w-4" />;
    }
  };

  const getStatusBadgeVariant = (status: EscrowStatusEnum) => {
    switch (status) {
      case EscrowStatusEnum.Completed:
        return 'default';
      case EscrowStatusEnum.Cancelled:
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Escrow Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading escrow data...</p>
        </CardContent>
      </Card>
    );
  }

  if (escrows.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Escrow Status
          </CardTitle>
          <CardDescription>
            {userRole === 'client' 
              ? 'Create escrows to secure payments for your gigs'
              : 'Your escrow-secured gigs will appear here'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">
            No escrows found for your gigs
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Escrow Status ({escrows.length})
        </CardTitle>
        <CardDescription>
          Track your escrow-secured payments
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {escrows.map((escrow) => (
            <Card key={escrow.gigId} className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="font-semibold">{escrow.gigTitle}</h4>
                    <Badge 
                      variant={getStatusBadgeVariant(escrow.status)}
                      className="flex items-center gap-1"
                    >
                      {getStatusIcon(escrow.status)}
                      {escrowService.getStatusText(escrow.status)}
                    </Badge>
                  </div>
                  
                  <div className="space-y-1 text-sm text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Gig ID:</span>
                      <span className="font-mono">#{escrow.gigId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Amount:</span>
                      <span className="font-semibold text-foreground">{escrow.amount} AVAX</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Created:</span>
                      <span>{new Date(escrow.createdAt * 1000).toLocaleDateString()}</span>
                    </div>
                    {userRole === 'client' && (
                      <div className="flex justify-between">
                        <span>Freelancer:</span>
                        <span className="font-mono">
                          {escrow.freelancer.slice(0, 6)}...{escrow.freelancer.slice(-4)}
                        </span>
                      </div>
                    )}
                    {userRole === 'freelancer' && (
                      <div className="flex justify-between">
                        <span>Client:</span>
                        <span className="font-mono">
                          {escrow.client.slice(0, 6)}...{escrow.client.slice(-4)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="ml-4">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      // Open blockchain explorer for the escrow
                      const explorerUrl = import.meta.env.VITE_CHAIN_ID === '43113' 
                        ? 'https://testnet.snowtrace.io' 
                        : 'https://snowtrace.io';
                      window.open(`${explorerUrl}/address/${import.meta.env.VITE_GIG_ESCROW_ADDRESS}`, '_blank');
                    }}
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Status-specific information */}
              {escrow.status === EscrowStatusEnum.Pending && (
                <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    {userRole === 'client' 
                      ? 'Waiting for freelancer to start work'
                      : 'Funds secured! You can start working on this gig'
                    }
                  </p>
                </div>
              )}

              {escrow.status === EscrowStatusEnum.Active && (
                <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    {userRole === 'client' 
                      ? 'Freelancer is working. Release funds when work is completed'
                      : 'Work in progress. Funds will be released when client approves'
                    }
                  </p>
                </div>
              )}

              {escrow.status === EscrowStatusEnum.Completed && (
                <div className="mt-3 p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-800">
                    ✅ {userRole === 'client' 
                      ? 'Funds successfully released to freelancer'
                      : 'Payment received! Gig completed successfully'
                    }
                  </p>
                </div>
              )}

              {escrow.status === EscrowStatusEnum.Cancelled && (
                <div className="mt-3 p-3 bg-red-50 rounded-lg">
                  <p className="text-sm text-red-800">
                    ❌ Escrow cancelled - funds refunded to client
                  </p>
                </div>
              )}
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
