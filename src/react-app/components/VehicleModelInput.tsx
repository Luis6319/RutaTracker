import { useState, useEffect, useRef } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const COMMON_MODELS_BY_BRAND: Record<string, string[]> = {
    'JAC': ['JAC8', 'Sunray', 'X200', 'E10X'],
    'Ford': ['F-150', 'Transit', 'Ranger', 'Super Duty'],
    'Chevrolet': ['Silverado', 'Express', 'Colorado', 'Tornado'],
    'Nissan': ['NP300', 'Urvan', 'Frontier'],
    'Volkswagen': ['Crafter', 'Transporter', 'Caddy'],
    'Mercedes-Benz': ['Sprinter', 'Vito'],
    'Hino': ['Serie 300', 'Serie 500'],
    'Isuzu': ['ELF 100', 'ELF 200', 'ELF 300', 'ELF 400', 'Forward'],
    'Freightliner': ['M2', 'Cascadia', 'Columbia'],
    'Kenworth': ['T680', 'T880', 'T370'],
    'Scania': ['Serie R', 'Serie P', 'Serie G'],
    'Volvo': ['VNL', 'VNR', 'FH', 'FM']
};

interface VehicleModelInputProps {
    value: string;
    brand: string;
    onChange: (value: string) => void;
    placeholder?: string;
    required?: boolean;
    disabled?: boolean;
}

export default function VehicleModelInput({
    value,
    brand,
    onChange,
    placeholder = "Ingresar modelo...",
    required = false,
    disabled = false
}: VehicleModelInputProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const availableModels = brand && COMMON_MODELS_BY_BRAND[brand] ? COMMON_MODELS_BY_BRAND[brand] : [];
    const filteredModels = availableModels.filter(m => m.toLowerCase().includes(value.toLowerCase()));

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
        onChange(e.target.value);
        if (availableModels.length > 0) {
            setIsOpen(true);
        }
    };

    const handleModelSelect = (model: string) => {
        onChange(model);
        setIsOpen(false);
        inputRef.current?.blur();
    };

    const showDropdown = isOpen && filteredModels.length > 0;

    return (
        <div className="relative" ref={dropdownRef}>
            <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={handleInputChange}
                onFocus={() => {
                    if (availableModels.length > 0) setIsOpen(true);
                }}
                placeholder={placeholder}
                required={required}
                disabled={disabled}
                className={`w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500`}
            />

            {availableModels.length > 0 && (
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`} />
                </div>
            )}

            {showDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto">
                    {filteredModels.map((model, index) => (
                        <button
                            key={model}
                            type="button"
                            onClick={() => handleModelSelect(model)}
                            className={`w-full px-3 py-2 text-left hover:bg-blue-50 hover:text-blue-700 transition-colors ${index > 0 ? 'border-t border-gray-100' : ''
                                } ${model === value ? 'bg-blue-50 text-blue-700' : 'text-gray-900'}`}
                        >
                            {model}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
