import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ucbcyflzfujjmnydymmf.supabase.co";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_TVXIxKcqzbc8X1BznzFQEQ_YZ68xPix";

export const supabase = createClient(supabaseUrl, supabaseKey);
//TODO: move functions into separate files based on usage
//Test Functions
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

//Register Functions
export async function registerUser(email, password) {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
    });

    if (error) {
        console.log(error.message);
        return;
    }
    //insert the user into the database
    insertUserIntoDatabase(email);
    console.log('User:', data.user);
    console.log('Session:', data.session);
}

//Login Functions
export async function loginUser(email, password) {
    const { data, error } =
        await supabase.auth.signInWithPassword({
            email,
            password,
        });

    if (error) {
        console.error(error.message);
        return;
    }
    console.log('Logged in user:', data.user);
    console.log('Session:', data.session);
}

//Insert new user into database
async function insertUserIntoDatabase(email) {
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