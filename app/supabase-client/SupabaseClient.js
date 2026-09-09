import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ucbcyflzfujjmnydymmf.supabase.co";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_TVXIxKcqzbc8X1BznzFQEQ_YZ68xPix";

export const supabase = createClient(supabaseUrl, supabaseKey);


export async function testDatabaseSelect() {
    const { data, error } = await supabase
        .from('USERS')
        .select('*')

    if (error) {
        console.error(error);
    } else {
        console.log(data);
    }
    return data;
}

export async function testDatabaseInsert(email) {
    const { data, error } = await supabase
        .from('USERS')
        .insert({
            email: email

        })

    if (error) {
        console.error(error);
    } else {
        console.log(data);
    }
}