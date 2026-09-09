"use client";
import { useState } from "react";
import { registerUser } from "../supabase-client/SupabaseClient";


export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    function handleSubmit(e) {
        e.preventDefault();
        console.log("register");
    }

    function testRegistration() {
        
    }
    return (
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
            <button onClick={(e) => registerUser(email, password)}>Register</button>
        </div>
    );
}
