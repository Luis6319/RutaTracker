import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@getmocha/users-service/react';
import { Truck, Loader2, Shield, User } from 'lucide-react';
import type { ExtendedMochaUser } from '@/shared/types';

export default function Home() {
  const navigate = useNavigate();
  const { user, isPending } = useAuth();
  const extendedUser = user as ExtendedMochaUser;

  useEffect(() => {
    if (extendedUser?.app_user) {
      // Redirect based on user role if already logged in
      if (extendedUser.app_user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/driver');
      }
    }
  }, [extendedUser, navigate]);

  if (isPending) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="animate-spin">
          <Loader2 className="w-10 h-10 text-blue-600" />
        </div>
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="animate-spin">
          <Loader2 className="w-10 h-10 text-blue-600" />
        </div>
        <p className="mt-4 text-gray-600">Redirigiendo...</p>
      </div>
    );
  }

  const handleAdminAccess = () => {
    // Direct access to admin panel for development
    navigate('/admin');
  };

  const handleDriverAccess = () => {
    navigate('/driver/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-4xl mx-auto">
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full mb-6">
              <Truck className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-5xl font-bold text-gray-900 mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              RutaTracker
            </h1>
          </div>

          

          {/* Access Selection */}
          <div className="mb-8">
            
            <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              {/* Administrator Access */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                  <Shield className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-6">
                  ADMINISTRADOR
                </h3>
                <button
                  onClick={handleAdminAccess}
                  className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  Acceder
                </button>
              </div>

              {/* Driver Access */}
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
                <div className="w-16 h-16 bg-gradient-to-r from-green-600 to-emerald-600 rounded-full flex items-center justify-center mb-6 mx-auto">
                  <User className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-6">
                  CHOFER
                </h3>
                <button
                  onClick={handleDriverAccess}
                  className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  Acceder
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      
    </div>
  );
}
