import React from 'react';

interface CurrencyDisplayProps {
  amount: number;
  className?: string;
  showKobo?: boolean;
}

export const formatNaira = (val: number, showKobo = true): string => {
  if (typeof val !== 'number' || isNaN(val)) return '₦0.00';
  return '₦' + val.toLocaleString('en-NG', {
    minimumFractionDigits: showKobo ? 2 : 0,
    maximumFractionDigits: showKobo ? 2 : 0,
  });
};

export const CurrencyDisplay: React.FC<CurrencyDisplayProps> = ({ amount, className = '', showKobo = true }) => {
  return (
    <span className={`naira-sign tracking-tight ${className}`}>
      {formatNaira(amount, showKobo)}
    </span>
  );
};

