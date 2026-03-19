
import { supabase } from './src/react-app/lib/supabase';

async function check() {
    const { data, error } = await supabase.from('drivers').select('*').limit(1);
    console.log(JSON.stringify(data?.[0], null, 2));
}
check();
