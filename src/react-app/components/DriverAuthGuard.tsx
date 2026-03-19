import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useDriverAuth } from '@/react-app/contexts/DriverAuthContext';
import { Loader2 } from 'lucide-react';

interface DriverAuthGuardProps {
  children: React.ReactNode;
}

export default function DriverAuthGuard({ children }: DriverAuthGuardProps) {
  const { driver, isLoading } = useDriverAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && !driver) {
      navigate('/driver/login');
    }
  }, [driver, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin mb-4">
          <Loader2 className="w-10 h-10 text-blue-600" />
        </div>
        <p className="text-gray-600">Verificando sesión...</p>
      </div>
    );
  }

  if (!driver) {
    return null; // Will redirect in useEffect
  }

  return <>{children}</>;
}
