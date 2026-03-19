import { useState } from 'react';
import { Check, AlertCircle, Loader2 } from 'lucide-react';

interface AddressVerificationInputProps {
  value: string;
  onChange: (value: string) => void;
  onVerificationComplete: (data: { city: string; state: string }) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}



export default function AddressVerificationInput({
  value,
  onChange,
  onVerificationComplete,
  placeholder = "Dirección completa",
  required = false,
  disabled = false
}: AddressVerificationInputProps) {
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const handleVerify = async () => {
    if (!value.trim()) {
      setVerificationError('Por favor ingresa una dirección');
      return;
    }

    setIsVerifying(true);
    setVerificationError(null);

    try {
      const response = await fetch('/api/verify-address', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ address: value }),
      });

      const result = await response.json();

      if (result.success) {
        setIsVerified(true);
        onVerificationComplete({
          city: result.data.city,
          state: result.data.state
        });
      } else {
        setVerificationError(result.error || 'Error al verificar la dirección');
        setIsVerified(false);
      }
    } catch (error) {
      console.error('Error verifying address:', error);
      setVerificationError('Error de conexión. Intenta nuevamente.');
      setIsVerified(false);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleAddressChange = (newValue: string) => {
    onChange(newValue);
    if (isVerified) {
      setIsVerified(false);
    }
    if (verificationError) {
      setVerificationError(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex space-x-2">
        <div className="flex-1">
          <input
            type="text"
            value={value}
            onChange={(e) => handleAddressChange(e.target.value)}
            placeholder={placeholder}
            required={required}
            disabled={disabled || isVerifying}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
          />
        </div>
        <button
          type="button"
          onClick={handleVerify}
          disabled={!value.trim() || isVerifying || isVerified || disabled}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
        >
          {isVerifying ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isVerified ? (
            <Check className="w-4 h-4" />
          ) : (
            'Verificar'
          )}
        </button>
      </div>

      {/* Status indicators */}
      {isVerified && (
        <div className="flex items-center text-sm text-green-600">
          <Check className="w-4 h-4 mr-1" />
          Dirección verificada correctamente
        </div>
      )}

      {verificationError && (
        <div className="flex items-center text-sm text-red-600">
          <AlertCircle className="w-4 h-4 mr-1" />
          {verificationError}
        </div>
      )}

      {!isVerified && value.trim() && !isVerifying && !verificationError && (
        <div className="text-sm text-amber-600">
          La dirección debe ser verificada antes de continuar
        </div>
      )}
    </div>
  );
}
