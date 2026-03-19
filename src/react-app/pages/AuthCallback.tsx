import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@getmocha/users-service/react';
import { Loader2, ArrowLeft } from 'lucide-react';
import type { ExtendedMochaUser } from '@/shared/types';

export default function AuthCallback() {
  const navigate = useNavigate();
  const { exchangeCodeForSessionToken, user } = useAuth();
  const extendedUser = user as ExtendedMochaUser;

  useEffect(() => {
    const handleCallback = async () => {
      try {
        await exchangeCodeForSessionToken();
        // Redirect will happen in the next effect when user is available
      } catch (error) {
        console.error('Error during authentication:', error);
        navigate('/');
      }
    };

    handleCallback();
  }, [exchangeCodeForSessionToken, navigate]);

  useEffect(() => {
    if (extendedUser?.app_user) {
      // Redirect based on user role
      if (extendedUser.app_user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/driver');
      }
    }
  }, [extendedUser, navigate]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Back Button */}
      <button
        onClick={() => navigate('/')}
        className="fixed top-4 left-4 z-10 flex items-center px-4 py-2 bg-white/80 backdrop-blur-sm text-gray-700 hover:text-gray-900 hover:bg-white/90 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 border border-white/20"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        <span className="text-sm font-medium">Volver al inicio</span>
      </button>

      <div className="text-center">
        <div className="animate-spin mb-4">
          <Loader2 className="w-12 h-12 text-blue-600 mx-auto" />
        </div>
        <h2 className="text-xl font-semibold text-gray-800 mb-2">
          Autenticando...
        </h2>
        <p className="text-gray-600">
          Te estamos redirigiendo a tu panel de control
        </p>
      </div>
    </div>
  );
}
