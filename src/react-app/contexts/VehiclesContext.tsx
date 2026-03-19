import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface VehiclesContextType {
    vehicles: any[];
    loading: boolean;
    refreshVehicles: () => Promise<void>;
    updateVehicleGlobal: (updated: any) => void;
}

const VehiclesContext = createContext<VehiclesContextType | undefined>(undefined);

export function VehiclesProvider({ children }: { children: ReactNode }) {
    const [vehicles, setVehicles] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const refreshVehicles = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('vehicles')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            if (data) {
                setVehicles(data);
            }
        } catch (error) {
            console.error('Error fetching vehicles from Supabase:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateVehicleGlobal = (updated: any) => {
        setVehicles(prev => prev.map(v => v.id === updated.id ? updated : v));
    };

    useEffect(() => {
        refreshVehicles();
    }, []);

    return (
        <VehiclesContext.Provider value={{ vehicles, loading, refreshVehicles, updateVehicleGlobal }}>
            {children}
        </VehiclesContext.Provider>
    );
}

export function useVehicles() {
    const context = useContext(VehiclesContext);
    if (context === undefined) {
        throw new Error('useVehicles must be used within a VehiclesProvider');
    }
    return context;
}
