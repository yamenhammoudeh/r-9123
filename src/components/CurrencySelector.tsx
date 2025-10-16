import { useCurrency } from '@/contexts/CurrencyContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Coins, DollarSign } from 'lucide-react';

export const CurrencySelector = () => {
  const { currency, setCurrency } = useCurrency();

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium">Valuta:</label>
      <Select value={currency} onValueChange={(value: any) => setCurrency(value)}>
        <SelectTrigger className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="coins">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4" />
              <span>Coins</span>
            </div>
          </SelectItem>
          <SelectItem value="NOK">
            <div className="flex items-center gap-2">
              <span>kr</span>
              <span>NOK</span>
            </div>
          </SelectItem>
          <SelectItem value="USD">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              <span>USD</span>
            </div>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};
