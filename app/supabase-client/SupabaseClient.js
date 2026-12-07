import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ucbcyflzfujjmnydymmf.supabase.co";
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_TVXIxKcqzbc8X1BznzFQEQ_YZ68xPix";

export const supabase = createClient(supabaseUrl, supabaseKey);
//TODO: move functions into separate files based on usage
//Test Functions
// Fetch users and log the query result.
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

// Test inserting an email into the users table.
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
// Sign up with Supabase and create a matching user record.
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
// Sign in with email and password through Supabase.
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
// Insert the registered email into the users table.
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
