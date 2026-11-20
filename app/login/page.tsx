"use client";
import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { supabase } from "../supabase-client/SupabaseClient.js";
import { testDatabaseSelect } from "../supabase-client/SupabaseClient.js";
import { testDatabaseInsert } from "../supabase-client/SupabaseClient.js";
import { loginUser } from "../supabase-client/SupabaseClient.js";
import { useRouter } from "next/navigation";
export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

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
    function handleSubmit(e) {
        e.preventDefault();
        console.log("submit");
        //test supabase auth
        loginUser(email, password);
        
        router.push("/homepage");
    }
    
    return (
        <>
            <div>
                <form onSubmit={handleSubmit}>
                    <input
                        type="email"
                        value={email}
                        placeholder="Enter email"
                        onChange={(e) => setEmail((prev) => e.target.value)}
                    />
                    <input
                        type="password"
                        value={password}
                        placeholder="enter password"
                        onChange={(e) => setPassword((prev) => e.target.value)}
                    />
                    <input
                        type="submit"
                    />
                </form>
                <button onClick={testDatabaseSelect}>Database</button>
                <button onClick={(e) => testDatabaseInsert(email)}>insert</button>
            </div>
        </>

    );
}
