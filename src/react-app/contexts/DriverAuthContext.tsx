import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { Driver } from '@/shared/types';

interface DriverAuthContextValue {
  driver: Driver | null;
  isLoading: boolean;
  login: (driverNumber: string, password: string) => Promise<boolean>;
  logout: () => void;
  checkSession: () => Promise<void>;
}

const DriverAuthContext = createContext<DriverAuthContextValue | null>(null);

export function DriverAuthProvider({ children }: { children: ReactNode }) {
  const [driver, setDriver] = useState<Driver | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkSession = async () => {
    try {
      const response = await fetch('/api/driver/session');
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          setDriver(result.data);
        }
      }
    } catch (error) {
      console.error('Error checking driver session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (driverNumber: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/driver/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ driver_number: driverNumber, password }),
      });

      const result = await response.json();
      
      if (result.success && result.data) {
        setDriver(result.data);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error logging in:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/driver/logout', { method: 'POST' });
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      setDriver(null);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  return (
    <DriverAuthContext.Provider
      value={{
        driver,
        isLoading,
        login,
        logout,
        checkSession,
      }}
    >
      {children}
    </DriverAuthContext.Provider>
  );
}

export function useDriverAuth() {
  const context = useContext(DriverAuthContext);
  if (!context) {
    throw new Error('useDriverAuth must be used within a DriverAuthProvider');
  }
  return context;
}
