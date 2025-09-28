import { useState } from 'react';
import { FractionalQuantity, InventoryUtils } from '../../services/api';

interface FractionalQuantityInputProps {
  value: FractionalQuantity;
  onChange: (value: FractionalQuantity) => void;
  className?: string;
  placeholder?: string;
}

export const FractionalQuantityInput: React.FC<FractionalQuantityInputProps> = ({
  value,
  onChange,
  className = '',
  placeholder = 'Enter quantity'
}) => {
  const [inputMode, setInputMode] = useState<'fractional' | 'decimal'>('fractional');
  const [decimalValue, setDecimalValue] = useState(
    InventoryUtils.convertFractionalToDecimal(value)
  );

  const handleWholeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const whole = parseInt(e.target.value) || 0;
    onChange({ ...value, whole });
  };

  const handleNumeratorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numerator = parseInt(e.target.value) || 0;
    onChange({ ...value, numerator });
  };

  const handleDenominatorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const denominator = parseInt(e.target.value);
    onChange({ ...value, denominator });
  };

  const handleDecimalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const decimal = parseFloat(e.target.value) || 0;
    setDecimalValue(decimal);
    const fractional = InventoryUtils.convertDecimalToFractional(decimal);
    onChange(fractional);
  };

  const commonDenominators = [2, 3, 4, 8];

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center space-x-2 mb-2">
        <button
          type="button"
          onClick={() => setInputMode('fractional')}
          className={`px-3 py-1 text-xs rounded transition-colors ${
            inputMode === 'fractional'
              ? 'bg-gold-500 text-dark-900'
              : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
          }`}
        >
          Fractional
        </button>
        <button
          type="button"
          onClick={() => setInputMode('decimal')}
          className={`px-3 py-1 text-xs rounded transition-colors ${
            inputMode === 'decimal'
              ? 'bg-gold-500 text-dark-900'
              : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
          }`}
        >
          Decimal
        </button>
      </div>

      {inputMode === 'fractional' ? (
        <div className="flex items-center space-x-2">
          <input
            type="number"
            min="0"
            value={value.whole}
            onChange={handleWholeChange}
            placeholder="0"
            className="art-deco-input w-20 text-center"
          />
          {value.numerator > 0 && (
            <>
              <input
                type="number"
                min="0"
                max={value.denominator - 1}
                value={value.numerator}
                onChange={handleNumeratorChange}
                className="art-deco-input w-16 text-center"
              />
              <span className="text-artdeco-secondary">/</span>
              <select
                value={value.denominator}
                onChange={handleDenominatorChange}
                className="art-deco-input w-16 text-center"
              >
                {commonDenominators.map(den => (
                  <option key={den} value={den}>{den}</option>
                ))}
              </select>
            </>
          )}
          <button
            type="button"
            onClick={() => onChange({ ...value, numerator: value.numerator > 0 ? 0 : 1, denominator: 2 })}
            className="text-xs text-artdeco-accent hover:text-gold-400 transition-colors"
          >
            {value.numerator > 0 ? '× Remove fraction' : '+ Add fraction'}
          </button>
        </div>
      ) : (
        <input
          type="number"
          min="0"
          step="0.25"
          value={decimalValue}
          onChange={handleDecimalChange}
          placeholder={placeholder}
          className={`art-deco-input ${className}`}
        />
      )}

      <div className="text-xs text-artdeco-secondary opacity-70">
        Display: {InventoryUtils.formatFractionalQuantity(value)}
        {inputMode === 'fractional' && (
          <span className="ml-2">
            (Decimal: {InventoryUtils.convertFractionalToDecimal(value)})
          </span>
        )}
      </div>
    </div>
  );
};