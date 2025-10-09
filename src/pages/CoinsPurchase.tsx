import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Coins, CreditCard, Check } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

const CoinsPurchase = () => {
  const [selectedPackage, setSelectedPackage] = useState<any>(null);
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const packages = [
    { coins: 100, price: 99, popular: false },
    { coins: 250, price: 225, popular: false },
    { coins: 500, price: 425, popular: true },
    { coins: 1000, price: 800, popular: false },
    { coins: 2500, price: 1875, popular: false },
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

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-foreground mb-4">Kjøp Coins</h1>
          <p className="text-muted-foreground">
            Velg en coins-pakke og betal enkelt med din foretrukne metode
          </p>
        </div>

        {/* Packages */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-12">
          {packages.map((pkg) => (
            <Card
              key={pkg.coins}
              className={`cursor-pointer transition-all hover:shadow-lg ${
                selectedPackage?.coins === pkg.coins
                  ? 'ring-2 ring-primary'
                  : ''
              } ${pkg.popular ? 'border-primary' : ''}`}
              onClick={() => setSelectedPackage(pkg)}
            >
              {pkg.popular && (
                <div className="bg-primary text-primary-foreground text-center py-2 text-sm font-medium">
                  Mest Populær
                </div>
              )}
              <CardHeader className="text-center">
                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                  <Coins className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-3xl font-bold">{pkg.coins}</CardTitle>
                <p className="text-muted-foreground">Coins</p>
              </CardHeader>
              <CardContent className="text-center">
                <div className="text-2xl font-bold mb-2">{pkg.price} kr</div>
                <p className="text-sm text-muted-foreground">
                  {(pkg.price / pkg.coins).toFixed(2)} kr/coin
                </p>
                {selectedPackage?.coins === pkg.coins && (
                  <Badge className="mt-4" variant="secondary">
                    <Check className="h-3 w-3 mr-1" />
                    Valgt
                  </Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Payment Methods */}
        {selectedPackage && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Velg Betalingsmetode</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            </CardContent>
          </Card>
        )}

        {/* Purchase Button */}
        {selectedPackage && selectedMethod && (
          <div className="text-center">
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
      </div>
    </div>
  );
};

export default CoinsPurchase;
