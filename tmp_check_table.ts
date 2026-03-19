
import { supabase } from './src/react-app/lib/supabase';

async function check() {
    const { data, error } = await supabase.from('driver_vehicles').select('*').limit(1);
    if (error) console.error("Table driver_vehicles error:", error);
    else console.log("Table driver_vehicles exists");
}
check();
