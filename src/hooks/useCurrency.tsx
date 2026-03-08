import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';

type CurrencyCode = 'USD' | 'EUR' | 'NGN' | 'GBP';

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  convert: (usdAmount: number) => number;
  format: (usdAmount: number) => string;
  symbol: string;
}

const RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  NGN: 1580,
  GBP: 0.79,
};

const SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  NGN: '₦',
  GBP: '£',
};

const CurrencyContext = createContext<CurrencyContextType | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(
    () => (localStorage.getItem('cp_currency') as CurrencyCode) || 'USD'
  );
  const [rates, setRates] = useState(RATES);

  useEffect(() => {
    // Fetch live rates (fallback to defaults)
    fetch('https://api.exchangerate-api.com/v4/latest/USD')
      .then(r => r.json())
      .then(data => {
        if (data.rates) {
          setRates({
            USD: 1,
            EUR: data.rates.EUR || RATES.EUR,
            NGN: data.rates.NGN || RATES.NGN,
            GBP: data.rates.GBP || RATES.GBP,
          });
        }
      })
      .catch(() => {}); // fallback to defaults
  }, []);

  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
    localStorage.setItem('cp_currency', c);
  }, []);

  const convert = useCallback((usdAmount: number) => {
    return usdAmount * rates[currency];
  }, [currency, rates]);

  const format = useCallback((usdAmount: number) => {
    const converted = usdAmount * rates[currency];
    return `${SYMBOLS[currency]}${converted.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }, [currency, rates]);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, convert, format, symbol: SYMBOLS[currency] }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
  { code: 'NGN', label: 'Nigerian Naira', symbol: '₦' },
  { code: 'GBP', label: 'British Pound', symbol: '£' },
];
