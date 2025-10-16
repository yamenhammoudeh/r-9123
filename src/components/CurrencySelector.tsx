import { useCurrency } from '@/contexts/CurrencyContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Coins } from 'lucide-react';

export const CurrencySelector = () => {
  const { currency, setCurrency, currencies, isLoading } = useCurrency();

  if (isLoading) {
    return <div className="text-sm">Laster...</div>;
  }

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium">Valuta:</label>
      <Select value={currency} onValueChange={(value: string) => setCurrency(value)}>
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {currencies.map((curr) => (
            <SelectItem key={curr.id} value={curr.code}>
              <div className="flex items-center gap-2">
                {curr.code === 'coins' ? (
                  <>
                    <Coins className="h-4 w-4" style={{ color: "#f59e0b" }} />
                    <span>{curr.name}</span>
                  </>
                ) : (
                  <>
                    {curr.symbol && curr.symbol.trim() !== '' && <span>{curr.symbol}</span>}
                    <span>{curr.code && curr.code.trim() !== '' ? curr.code : curr.name}</span>
                  </>
                )}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
