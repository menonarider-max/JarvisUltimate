import { useState } from 'react';
import { ProductUnitType, InventoryUtils } from '../../services/api';
import { ChevronDown } from 'lucide-react';

interface UnitSelectorProps {
  value: string;
  onChange: (unit: string) => void;
  availableUnits?: ProductUnitType[];
  allowCustom?: boolean;
  className?: string;
}

export const UnitSelector: React.FC<UnitSelectorProps> = ({
  value,
  onChange,
  availableUnits = [],
  allowCustom = true,
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [customUnit, setCustomUnit] = useState('');

  const defaultUnits = InventoryUtils.getCommonProduceUnits();
  const allUnits = availableUnits.length > 0 ? availableUnits : defaultUnits;

  const handleUnitSelect = (unit: string) => {
    onChange(unit);
    setIsOpen(false);
  };

  const handleCustomSubmit = () => {
    if (customUnit.trim()) {
      handleUnitSelect(customUnit.trim());
      setCustomUnit('');
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="art-deco-input w-full flex items-center justify-between cursor-pointer"
      >
        <span className="capitalize">
          {value || 'Select unit'}
        </span>
        <ChevronDown
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-artdeco-light border border-gold-500 border-opacity-30 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          <div className="p-2 space-y-1">
            {allUnits.map((unit) => (
              <button
                key={unit.unit_type}
                type="button"
                onClick={() => handleUnitSelect(unit.unit_type)}
                className={`w-full text-left px-3 py-2 rounded transition-colors capitalize ${
                  value === unit.unit_type
                    ? 'bg-gold-500 bg-opacity-20 text-artdeco-primary'
                    : 'hover:bg-gold-500 hover:bg-opacity-10 text-artdeco-secondary'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>{unit.unit_type}</span>
                  {unit.is_primary && (
                    <span className="text-xs text-gold-500">Primary</span>
                  )}
                </div>
                {unit.conversion_to_base && (
                  <div className="text-xs text-artdeco-secondary opacity-70">
                    {unit.conversion_to_base}x base unit
                  </div>
                )}
              </button>
            ))}

            {allowCustom && (
              <div className="border-t border-gold-500 border-opacity-20 pt-2 mt-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    placeholder="Custom unit"
                    className="flex-1 px-3 py-2 text-sm border border-gold-500 border-opacity-30 rounded focus:outline-none focus:border-gold-500"
                    onKeyPress={(e) => e.key === 'Enter' && handleCustomSubmit()}
                  />
                  <button
                    type="button"
                    onClick={handleCustomSubmit}
                    className="px-3 py-2 text-xs bg-gold-500 text-dark-900 rounded hover:bg-gold-400 transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Overlay to close dropdown */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};