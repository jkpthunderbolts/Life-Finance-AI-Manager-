export const CURRENCIES = {
  INR: { symbol: '₹', name: 'Indian Rupee' },
  USD: { symbol: '$', name: 'US Dollar' },
  EUR: { symbol: '€', name: 'Euro' },
  GBP: { symbol: '£', name: 'British Pound' },
  JPY: { symbol: '¥', name: 'Japanese Yen' },
  CAD: { symbol: 'C$', name: 'Canadian Dollar' },
  AUD: { symbol: 'A$', name: 'Australian Dollar' },
  CHF: { symbol: 'CHF', name: 'Swiss Franc' },
  CNY: { symbol: '¥', name: 'Chinese Yuan' },
  KRW: { symbol: '₩', name: 'South Korean Won' },
};

export const formatCurrency = (amount: number, currency: string = 'INR'): string => {
  const currencyInfo = CURRENCIES[currency as keyof typeof CURRENCIES] || CURRENCIES.INR;
  
  // Format number with commas for readability
  const formattedAmount = Math.abs(amount).toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });

  return `${currencyInfo.symbol}${formattedAmount}`;
};

export const getCurrencySymbol = (currency: string = 'INR'): string => {
  const currencyInfo = CURRENCIES[currency as keyof typeof CURRENCIES] || CURRENCIES.INR;
  return currencyInfo.symbol;
};

export const getCurrencyOptions = () => {
  return Object.entries(CURRENCIES).map(([code, info]) => ({
    value: code,
    label: `${info.symbol} ${info.name}`,
  }));
};
