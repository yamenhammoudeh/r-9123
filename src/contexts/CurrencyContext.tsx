import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Currency {
  id: string;
  name: string;
  code: string;
  symbol: string | null;
  is_default: boolean;
  is_active: boolean;
  display_order: number;
}

interface CurrencyContextType {
  currency: string;
  setCurrency: (currency: string) => void;
  formatPrice: (price: number) => string;
  currencies: Currency[];
  currentCurrency: Currency | undefined;
  isLoading: boolean;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const { data: currencies = [], isLoading } = useQuery({
    queryKey: ['currencies'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('currencies')
        .select('*')
        .eq('is_active', true)
        .order('display_order');
      
      if (error) throw error;
      return data as Currency[];
    },
  });

  const defaultCurrency = currencies.find(c => c.is_default);
  
  const [currency, setCurrencyState] = useState<string>(() => {
    const saved = localStorage.getItem('preferredCurrency');
    // Respect even an empty string as a valid saved choice
    if (saved !== null) return saved;
    return 'coins';
  });

  const setCurrency = (newCurrency: string) => {
    setCurrencyState(newCurrency);
    localStorage.setItem('preferredCurrency', newCurrency);
    localStorage.setItem('preferredCurrencyUserSelected', 'true');
  };

  // Sync currency with default when user's preference is not explicitly chosen or invalid
  useEffect(() => {
    const saved = localStorage.getItem('preferredCurrency');
    const userSelected = localStorage.getItem('preferredCurrencyUserSelected') === 'true';
    const defaultCode = defaultCurrency?.code;

    // If no saved preference at all, adopt default (allow empty string as a valid default)
    if (saved === null && defaultCode !== undefined) {
      setCurrencyState(defaultCode);
      localStorage.setItem('preferredCurrency', defaultCode);
      localStorage.setItem('preferredCurrencyUserSelected', 'false');
      return;
    }

    // If saved exists but is invalid/inactive, fall back to default
    if (saved !== null) {
      const exists = currencies.some(c => c.code === saved && c.is_active);
      if (!exists && defaultCode !== undefined) {
        setCurrencyState(defaultCode);
        localStorage.setItem('preferredCurrency', defaultCode);
        localStorage.setItem('preferredCurrencyUserSelected', 'false');
        return;
      }
    }

    // If saved was not explicitly chosen by user and admin changed default, adopt new default
    if (saved !== null && !userSelected && defaultCode !== undefined && saved !== defaultCode) {
      setCurrencyState(defaultCode);
      localStorage.setItem('preferredCurrency', defaultCode);
      localStorage.setItem('preferredCurrencyUserSelected', 'false');
    }
  }, [currencies, defaultCurrency?.code]);

  const currentCurrency = currencies.find(c => c.code === currency);

  const formatPrice = (price: number): string => {
    if (!currentCurrency) return `${price}`;

    if (currentCurrency.code === 'coins') {
      return `${price} coins`;
    }

    const parts: string[] = [];
    if (currentCurrency.symbol && currentCurrency.symbol.trim() !== '') {
      parts.push(currentCurrency.symbol);
    }
    parts.push(`${price}`);
    if (currentCurrency.code && currentCurrency.code.trim() !== '') {
      parts.push(currentCurrency.code);
    }
    return parts.join(' ');
  };

  return (
    <CurrencyContext.Provider value={{ 
      currency, 
      setCurrency, 
      formatPrice, 
      currencies,
      currentCurrency,
      isLoading
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
