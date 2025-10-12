import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Coins, CreditCard, Check, QrCode, Send, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Html5Qrcode } from 'html5-qrcode';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

const CoinsPurchase = () => {
  const [selectedPackage, setSelectedPackage] = useState<any>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [sendAmount, setSendAmount] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Fetch user's current coins
  const { data: profile } = useQuery({
    queryKey: ['profile-coins', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('coins')
        .eq('id', user?.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  const [expandedPackage, setExpandedPackage] = useState<number | null>(null);
  const [showPaymentMethods, setShowPaymentMethods] = useState(false);

  const packages = [
    { coins: 10, price: 10, popular: false },
    { coins: 20, price: 18, popular: false },
    { coins: 40, price: 35, popular: false },
    { coins: 50, price: 45, popular: true },
    { coins: 80, price: 70, popular: false },
    { coins: 100, price: 90, popular: false },
    { coins: 250, price: 220, popular: false },
    { coins: 500, price: 425, popular: false },
  ];

  const paymentMethods = [
    { id: 'stripe', name: 'Kredittkort (Stripe)', icon: CreditCard },
    { id: 'vipps', name: 'Vipps', icon: Coins },
    { id: 'paypal', name: 'PayPal', icon: CreditCard },
  ];

  const handlePurchase = async () => {
    if (!selectedPackage || !selectedMethod) {
      toast({
        title: 'Feil',
        description: 'Velg pakke og betalingsmetode',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('create-payment', {
        body: {
          packageId: selectedPackage.coins,
          paymentMethod: selectedMethod,
          amount: selectedPackage.price,
        },
      });

      if (error) throw error;

      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: 'Betalingsfeil',
        description: 'Kunne ikke starte betalingen. Prøv igjen senere.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const sendCoinsMutation = useMutation({
    mutationFn: async ({ toUserId, amount, message }: { toUserId: string; amount: number; message: string }) => {
      if (!user?.id) throw new Error('Not authenticated');
      
      // Check if sender has enough coins
      if (!profile || profile.coins < amount) {
        throw new Error('Ikke nok coins');
      }

      // Deduct coins from sender
      const { error: deductError } = await supabase
        .from('profiles')
        .update({ coins: profile.coins - amount })
        .eq('id', user.id);

      if (deductError) throw deductError;

      // Add coins to recipient
      const { data: recipientProfile, error: recipientError } = await supabase
        .from('profiles')
        .select('coins, full_name')
        .eq('id', toUserId)
        .single();

      if (recipientError) throw recipientError;

      const { error: addError } = await supabase
        .from('profiles')
        .update({ coins: recipientProfile.coins + amount })
        .eq('id', toUserId);

      if (addError) throw addError;

      // Create transfer record
      const { error: transferError } = await supabase
        .from('coin_transfers')
        .insert({
          from_user_id: user.id,
          to_user_id: toUserId,
          amount,
          message,
        });

      if (transferError) throw transferError;

      // Add wallet transactions
      await supabase.from('wallets').insert([
        {
          user_id: user.id,
          amount: -amount,
          type: 'sent',
          description: `Sendt ${amount} coins til ${recipientProfile.full_name}`,
        },
        {
          user_id: toUserId,
          amount: amount,
          type: 'received',
          description: `Mottatt ${amount} coins`,
        },
      ]);

      // Notify recipient
      await supabase.from('notifications').insert({
        user_id: toUserId,
        type: 'coins_received',
        title: `Du har mottatt ${amount} coins! 🪙`,
        message: message || `Du mottok ${amount} coins fra en venn`,
        link_url: '/profile',
      });

      // Check if recipient is a child and notify parent
      const { data: childLink } = await supabase
        .from('parent_child_links')
        .select('parent_id')
        .eq('child_id', toUserId)
        .eq('status', 'active')
        .single();

      if (childLink?.parent_id) {
        await supabase.from('notifications').insert({
          user_id: childLink.parent_id,
          type: 'child_coins_received',
          title: 'Barnet mottok coins',
          message: `Barnet ditt mottok ${amount} coins fra en venn`,
          link_url: '/parent-dashboard',
        });
      }

      return recipientProfile;
    },
    onSuccess: (recipientProfile) => {
      queryClient.invalidateQueries({ queryKey: ['profile-coins'] });
      toast({
        title: 'Coins sendt! 🎉',
        description: `${sendAmount} coins sendt til ${recipientProfile.full_name}`,
      });
      setShowSendDialog(false);
      setSendAmount('');
      setSendMessage('');
      setRecipientId('');
    },
    onError: (error: any) => {
      toast({
        title: 'Feil',
        description: error.message || 'Kunne ikke sende coins',
        variant: 'destructive',
      });
    },
  });

  const startQRScanner = async () => {
    setShowQRScanner(true);
    const html5QrCode = new Html5Qrcode('qr-reader');
    
    try {
      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          // Expect format: coin-wallet:{userId}
          if (decodedText.startsWith('coin-wallet:')) {
            const userId = decodedText.replace('coin-wallet:', '');
            setRecipientId(userId);
            html5QrCode.stop();
            setShowQRScanner(false);
            toast({
              title: 'QR-kode skannet!',
              description: 'Skriv inn beløp og send coins',
            });
          }
        },
        (errorMessage) => {
          console.log('QR scan error:', errorMessage);
        }
      );
    } catch (err) {
      console.error('Error starting QR scanner:', err);
      toast({
        title: 'Kamera feil',
        description: 'Kunne ikke starte QR-skanner',
        variant: 'destructive',
      });
      setShowQRScanner(false);
    }
  };

  const handleSendCoins = () => {
    const amount = parseInt(sendAmount);
    if (!amount || amount <= 0) {
      toast({
        title: 'Ugyldig beløp',
        description: 'Skriv inn et gyldig beløp',
        variant: 'destructive',
      });
      return;
    }

    if (!recipientId) {
      toast({
        title: 'Ingen mottaker',
        description: 'Skann en QR-kode først',
        variant: 'destructive',
      });
      return;
    }

    sendCoinsMutation.mutate({
      toUserId: recipientId,
      amount,
      message: sendMessage,
    });
  };

  return (
    <div className="min-h-screen bg-background py-12 px-4 pb-24">
      <div className="max-w-6xl mx-auto">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Tilbake
        </Button>
        
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">Coins</h1>
          <p className="text-muted-foreground mb-4">
            Kjøp coins eller send til venner
          </p>
          {profile && (
            <Badge variant="secondary" className="text-lg px-6 py-3 bg-primary/10 text-primary border-primary/20">
              <Coins className="h-5 w-5 mr-2" />
              Du har {profile.coins} coins
            </Badge>
          )}
        </div>

        {/* Send Coins Button */}
        <div className="flex justify-center mb-8">
          <Button
            size="lg"
            className="gap-2"
            onClick={() => setShowSendDialog(true)}
          >
            <Send className="h-5 w-5" />
            Send Coins til Venn
          </Button>
        </div>

        <h2 className="text-2xl font-bold text-center mb-6">Kjøp Coins</h2>
        
        {/* Packages - Compact Grid */}
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 mb-12">
          {packages.map((pkg) => {
            const isExpanded = expandedPackage === pkg.coins;
            
            return (
              <Card
                key={pkg.coins}
                className={`cursor-pointer transition-all hover:shadow-lg ${
                  isExpanded ? 'ring-2 ring-primary col-span-3 md:col-span-2' : ''
                } ${pkg.popular ? 'border-primary' : ''}`}
                onClick={() => {
                  setExpandedPackage(isExpanded ? null : pkg.coins);
                  setSelectedPackage(pkg);
                  setShowPaymentMethods(false);
                }}
              >
                {pkg.popular && !isExpanded && (
                  <div className="bg-primary text-primary-foreground text-center py-1 text-xs font-medium">
                    Populær
                  </div>
                )}
                
                {!isExpanded ? (
                  // Compact View
                  <CardContent className="p-4 text-center">
                    <Coins className="h-6 w-6 text-primary mx-auto mb-2" />
                    <div className="text-xl font-bold">{pkg.coins}</div>
                    <div className="text-sm font-semibold text-muted-foreground">{pkg.price} kr</div>
                  </CardContent>
                ) : (
                  // Expanded View
                  <>
                    {pkg.popular && (
                      <div className="bg-primary text-primary-foreground text-center py-2 text-sm font-medium">
                        Mest Populær
                      </div>
                    )}
                    <CardHeader className="text-center pb-4">
                      <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                        <Coins className="h-8 w-8 text-primary" />
                      </div>
                      <CardTitle className="text-3xl font-bold">{pkg.coins}</CardTitle>
                      <p className="text-muted-foreground">Coins</p>
                    </CardHeader>
                    <CardContent className="text-center pt-0">
                      <div className="text-2xl font-bold mb-2">{pkg.price} kr</div>
                      <p className="text-sm text-muted-foreground mb-4">
                        {(pkg.price / pkg.coins).toFixed(2)} kr/coin
                      </p>
                      <Button 
                        className="w-full"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowPaymentMethods(true);
                        }}
                      >
                        Kjøp
                      </Button>
                    </CardContent>
                  </>
                )}
              </Card>
            );
          })}
        </div>

        {/* Payment Methods */}
        {showPaymentMethods && selectedPackage && (
          <Card className="mb-8 animate-in slide-in-from-top-4">
            <CardHeader>
              <CardTitle>Velg Betalingsmetode</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                {paymentMethods.map((method) => {
                  const Icon = method.icon;
                  return (
                    <Button
                      key={method.id}
                      variant={selectedMethod === method.id ? 'default' : 'outline'}
                      className="h-20 flex flex-col gap-2"
                      onClick={() => setSelectedMethod(method.id)}
                    >
                      <Icon className="h-6 w-6" />
                      <span>{method.name}</span>
                    </Button>
                  );
                })}
              </div>
              
              {selectedMethod && (
                <div className="text-center pt-4 border-t">
                  <Button
                    size="lg"
                    className="px-12 py-6 text-lg"
                    onClick={handlePurchase}
                    disabled={loading}
                  >
                    {loading ? 'Behandler...' : `Betal ${selectedPackage.price} kr`}
                  </Button>
                  <p className="text-sm text-muted-foreground mt-4">
                    Sikker betaling - dine data er beskyttet
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Send Coins Dialog */}
        <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowSendDialog(false)}
                  className="absolute left-2 top-2"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                Send Coins til Venn
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4">
              {!recipientId ? (
                <div className="text-center py-8">
                  <QrCode className="h-16 w-16 mx-auto mb-4 text-primary" />
                  <p className="text-sm text-muted-foreground mb-4">
                    Skann vennens Coin Wallet QR-kode
                  </p>
                  <Button onClick={startQRScanner}>
                    <QrCode className="h-4 w-4 mr-2" />
                    Start QR-skanner
                  </Button>
                </div>
              ) : (
                <>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                    <Check className="h-5 w-5 text-green-600 mx-auto mb-1" />
                    <p className="text-sm text-green-700">Mottaker skannet!</p>
                  </div>

                  <div>
                    <Label htmlFor="send-amount">Antall coins</Label>
                    <Input
                      id="send-amount"
                      type="number"
                      placeholder="0"
                      value={sendAmount}
                      onChange={(e) => setSendAmount(e.target.value)}
                      min="1"
                      max={profile?.coins || 0}
                    />
                    {profile && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Du har {profile.coins} coins tilgjengelig
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="send-message">Melding (valgfritt)</Label>
                    <Textarea
                      id="send-message"
                      placeholder="Skriv en hyggelig melding..."
                      value={sendMessage}
                      onChange={(e) => setSendMessage(e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setRecipientId('');
                        setSendAmount('');
                        setSendMessage('');
                      }}
                    >
                      Avbryt
                    </Button>
                    <Button
                      className="flex-1"
                      onClick={handleSendCoins}
                      disabled={sendCoinsMutation.isPending || !sendAmount}
                    >
                      {sendCoinsMutation.isPending ? 'Sender...' : 'Send Coins'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* QR Scanner Dialog */}
        <Dialog open={showQRScanner} onOpenChange={setShowQRScanner}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowQRScanner(false)}
                  className="absolute left-2 top-2"
                >
                  <ArrowLeft className="h-5 w-5" />
                </Button>
                Skann QR-kode
              </DialogTitle>
            </DialogHeader>
            <div id="qr-reader" className="w-full"></div>
            <Button variant="outline" onClick={() => setShowQRScanner(false)}>
              Avbryt
            </Button>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default CoinsPurchase;
