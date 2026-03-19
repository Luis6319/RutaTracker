import { createContext, useContext, useState, ReactNode } from 'react';
import { RutaData } from '../data/rutasDatabase';

export type Role = 'ADMIN' | 'DRIVER';

export interface User {
    id: string;
    username: string;
    role: Role;
    // Driver-specific props
    driverName?: string;
    assignedRouteId?: number;
    assignedRouteName?: string;
    tmName?: string;
    baeStores?: string[];
}

interface AuthContextType {
    user: User | null;
    activeRoute: RutaData | null;
    setActiveRoute: (route: RutaData | null) => void;
    login: (u: string, p: string) => Promise<boolean>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [activeRoute, setActiveRoute] = useState<RutaData | null>(null);

    const login = async (u: string, p: string) => {
        // Mock authentication mimicking the DB
        if (u.toLowerCase() === 'admin' && p.toLowerCase() === 'admin') {
            setUser({ id: 'admin-1', username: 'Admin', role: 'ADMIN' });
            return true;
        }
        if (u === 'u1' && p === 'u1') {
            setUser({
                id: 'driver-1',
                username: u,
                role: 'DRIVER',
                driverName: 'Juan Pérez',
                assignedRouteId: 101, // Mock route id
                assignedRouteName: 'Ruta Hospital',
                tmName: 'Hospital General',
                baeStores: ["BAE Centro", "BAE Norte"]
            });
            return true;
        }
        if (u === 'A1' && p === 'A1') {
            setUser({
                id: 'A1',
                username: 'A1',
                role: 'DRIVER',
                driverName: 'Luis Enrique Ruiz Mendoza',
                assignedRouteId: 101,
                assignedRouteName: 'Ruta Ahome',
                tmName: 'Hospital General',
                baeStores: ["BAE Centro", "BAE Norte"]
            });
            return true;
        }
        if (u === 'A2' && p === 'A2') {
            setUser({
                id: 'A2',
                username: 'A2',
                role: 'DRIVER',
                driverName: 'Rafael Enrique Ruiz',
                assignedRouteId: 102,
                assignedRouteName: 'Ruta Abastos',
                tmName: 'Central de Abastos',
                baeStores: ["BAE Sur", "BAE Oriente"]
            });
            return true;
        }
        return false;
    };

    const logout = () => {
        setUser(null);
        setActiveRoute(null);
    };

    return (
        <AuthContext.Provider value={{ user, activeRoute, setActiveRoute, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
