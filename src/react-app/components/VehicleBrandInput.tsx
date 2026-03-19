import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const MEXICAN_VEHICLE_BRANDS = [
  'Audi', 'BMW', 'Chevrolet', 'Chrysler', 'Dacia', 'DAF', 'Daihatsu', 'Dodge',
  'Fiat', 'Ford', 'Freightliner', 'GMC', 'Hino', 'Honda', 'Hyundai', 'Infiniti',
  'International', 'Isuzu', 'Iveco', 'JAC', 'Jeep', 'Kenworth', 'KIA', 'Lada',
  'Lexus', 'Mack', 'MAN', 'Mazda', 'Mercedes-Benz', 'Mitsubishi', 'Mitsubishi Fuso',
  'Nissan', 'Peugeot', 'Peterbilt', 'RAM', 'Renault', 'Renault Trucks', 'Scania',
  'SEAT', 'Shacman', 'Sinotruk', 'Škoda', 'Suzuki', 'Toyota', 'UD Trucks',
  'Volkswagen', 'Volvo', 'Western Star'
].sort();

interface VehicleBrandInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}

export default function VehicleBrandInput({
  value,
  onChange,
  placeholder = "Buscar marca...",
  required = false,
  disabled = false
}: VehicleBrandInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(value);
  const [filteredBrands, setFilteredBrands] = useState(MEXICAN_VEHICLE_BRANDS);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSearchTerm(value);
  }, [value]);

  useEffect(() => {
    const filtered = MEXICAN_VEHICLE_BRANDS.filter(brand =>
      brand.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredBrands(filtered);
  }, [searchTerm]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    onChange(newValue);
    setIsOpen(true);
  };

  const handleBrandSelect = (brand: string) => {
    onChange(brand);
    setSearchTerm(brand);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  const isValidBrand = MEXICAN_VEHICLE_BRANDS.includes(value);

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          className={`w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500 ${
            isValidBrand && value ? 'border-green-300 bg-green-50' : 'border-gray-300'
          }`}
        />
        
        <div className="absolute inset-y-0 right-0 flex items-center pr-3">
          {isValidBrand && value ? (
            <Check className="w-4 h-4 text-green-600" />
          ) : (
            <ChevronDown 
              className={`w-4 h-4 text-gray-400 transition-transform ${
                isOpen ? 'transform rotate-180' : ''
              }`} 
            />
          )}
        </div>
      </div>

      {isOpen && filteredBrands.length > 0 && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto">
          {filteredBrands.map((brand, index) => (
            <button
              key={brand}
              type="button"
              onClick={() => handleBrandSelect(brand)}
              className={`w-full px-3 py-2 text-left hover:bg-blue-50 hover:text-blue-700 transition-colors ${
                index > 0 ? 'border-t border-gray-100' : ''
              } ${brand === value ? 'bg-blue-50 text-blue-700' : 'text-gray-900'}`}
            >
              {brand}
            </button>
          ))}
        </div>
      )}

      {isOpen && filteredBrands.length === 0 && searchTerm && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-3 text-center text-gray-500">
          No se encontraron marcas que coincidan con "{searchTerm}"
        </div>
      )}
    </div>
  );
}
