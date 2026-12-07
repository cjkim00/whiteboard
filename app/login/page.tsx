"use client";
import { useState, type ChangeEvent, type SyntheticEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "../supabase-client/SupabaseClient.js";
import { testDatabaseSelect } from "../supabase-client/SupabaseClient.js";
import { testDatabaseInsert } from "../supabase-client/SupabaseClient.js";
import { loginUser } from "../supabase-client/SupabaseClient.js";
import { useRouter } from "next/navigation";
// Render the sign-in form and database test controls.
export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    // Query the users table and log the result.
    async function testDatabaseSelect() {
        const { data, error } = await supabase
            .from('USERS')
            .select('*')

        if (error) {
            console.error(error);
        } else {
            console.log(data);
        }
    }
    /*
    async function testDatabaseInsert() {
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
    */
    // Start sign-in and navigate to the boards page.
    function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
        e.preventDefault();
        console.log("submit");
        //test supabase auth
        loginUser(email, password);
        
        router.push("/homepage");
    }
    
    function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
        setEmail(event.target.value);
    }

    function handlePasswordChange(event: ChangeEvent<HTMLInputElement>) {
        setPassword(event.target.value);
    }

    function handleDatabaseInsert() {
        testDatabaseInsert(email);
    }

    return (
        <>
            <div>
                <form onSubmit={handleSubmit}>
                    <input
                        type="email"
                        value={email}
                        placeholder="Enter email"
                        onChange={handleEmailChange}
                    />
                    <input
                        type="password"
                        value={password}
                        placeholder="enter password"
                        onChange={handlePasswordChange}
                    />
                    <input
                        type="submit"
                    />
                </form>
                <button onClick={testDatabaseSelect}>Database</button>
                <button onClick={handleDatabaseInsert}>insert</button>
            </div>
        </>

    );
}
