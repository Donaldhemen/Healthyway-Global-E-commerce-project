import React, { useEffect, useState } from 'react';
import { catalogService } from '../../services/catalogService';
import { Modal } from '../common/Modal';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { useCart } from '../../context/CartContext';

interface ProductComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  productIds: string[];
  onRemoveId: (id: string) => void;
}

export const ProductComparisonModal: React.FC<ProductComparisonModalProps> = ({
  isOpen,
  onClose,
  productIds,
  onRemoveId,
}) => {
  const [comparisonData, setComparisonData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { addItem } = useCart();

  useEffect(() => {
    if (isOpen && productIds.length > 0) {
      setIsLoading(true);
      catalogService
        .compareProducts(productIds)
        .then((data) => {
          setComparisonData(data);
        })
        .catch(() => {
          setComparisonData([]);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [isOpen, productIds]);

  if (!isOpen) return null;

  // Gather unique specification keys
  const allSpecKeys = Array.from(
    new Set(comparisonData.flatMap((item) => Object.keys(item.specifications || {})))
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Side-by-Side Equipment Comparison"
      subtitle={`Evaluating ${comparisonData.length} wellness devices across clinical parameters`}
      maxWidth="4xl"
    >
      {isLoading ? (
        <div className="py-16 text-center text-xs text-slate-500">
          <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading specification matrix...
        </div>
      ) : comparisonData.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-500">
          No comparison items selected. Select up to 3 products to compare technical specs.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="p-3 text-left font-bold text-slate-500 w-1/4">Specification</th>
                {comparisonData.map((item) => (
                  <th key={item.product.id} className="p-3 text-left font-bold text-slate-900 w-1/3">
                    <div className="relative">
                      <button
                        onClick={() => onRemoveId(item.product.id)}
                        className="absolute -top-1 -right-1 text-slate-400 hover:text-rose-500 text-sm font-bold"
                        title="Remove"
                      >
                        &times;
                      </button>
                      <img
                        src={item.product.primary_image}
                        alt={item.product.name}
                        className="w-16 h-16 object-cover rounded-xl mb-2 bg-slate-50"
                      />
                      <p className="font-extrabold text-slate-900 line-clamp-1">{item.product.name}</p>
                      <CurrencyDisplay amount={item.product.price_min} className="font-black text-brand-700 text-sm block my-1" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="p-3 font-semibold text-slate-500 bg-slate-50/50">Brand</td>
                {comparisonData.map((item) => (
                  <td key={item.product.id} className="p-3 font-bold text-slate-700">
                    {item.brand || item.product.brand_name}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-semibold text-slate-500 bg-slate-50/50">Nigerian Warranty</td>
                {comparisonData.map((item) => (
                  <td key={item.product.id} className="p-3 text-slate-700 font-medium">
                    🛡️ {item.warranty_months} Months (Ikeja & Abuja Centers)
                  </td>
                ))}
              </tr>
              {allSpecKeys.map((key) => (
                <tr key={key}>
                  <td className="p-3 font-semibold text-slate-500 bg-slate-50/50">{key}</td>
                  {comparisonData.map((item) => (
                    <td key={item.product.id} className="p-3 text-slate-800 font-medium">
                      {item.specifications[key] || '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
};

