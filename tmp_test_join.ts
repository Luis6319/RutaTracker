
import { supabase } from './src/react-app/lib/supabase';

async function check() {
    const { data, error } = await supabase
        .from('drivers')
        .select(`
            *,
            driver_vehicles(
                vehicle_id,
                vehicles(*)
            )
        `)
        .limit(1);
    
    if (error) console.error("Error:", error);
    else console.log("Data:", JSON.stringify(data, null, 2));
}
check();
