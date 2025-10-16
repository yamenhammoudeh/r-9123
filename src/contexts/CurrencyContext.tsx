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
    return saved || defaultCurrency?.code || 'coins';
  });

  const setCurrency = (newCurrency: string) => {
    setCurrencyState(newCurrency);
    localStorage.setItem('preferredCurrency', newCurrency);
  };

  // Sync currency with default when there's no saved preference or saved is invalid
  useEffect(() => {
    const saved = localStorage.getItem('preferredCurrency');
    const defaultCode = defaultCurrency?.code;

    if (!saved && defaultCode) {
      setCurrencyState(defaultCode);
      return;
    }

    if (saved) {
      const exists = currencies.some(c => c.code === saved && c.is_active);
      if (!exists && defaultCode) {
        setCurrencyState(defaultCode);
        localStorage.setItem('preferredCurrency', defaultCode);
      }
    }
  }, [currencies, defaultCurrency?.code]);

  const currentCurrency = currencies.find(c => c.code === currency);

  const formatPrice = (price: number): string => {
    if (!currentCurrency) return `${price}`;
    
    if (currentCurrency.code === 'coins') {
      return `${price} coins`;
    }
    
    if (currentCurrency.symbol) {
      return `${currentCurrency.symbol} ${price} ${currentCurrency.code}`;
    }
    
    return `${price} ${currentCurrency.code}`;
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
