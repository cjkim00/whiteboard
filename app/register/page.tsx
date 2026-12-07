"use client";
import { useState, type ChangeEvent, type SyntheticEvent } from "react";
import { registerUser } from "../supabase-client/SupabaseClient";


// Render the registration form.
export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // Intercept form submission and log the registration attempt.
    function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
        e.preventDefault();
        console.log("register");
    }

    // Reserve a placeholder for registration testing.
    function testRegistration() {
        
    }
    function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
        setEmail(event.target.value);
    }

    function handlePasswordChange(event: ChangeEvent<HTMLInputElement>) {
        setPassword(event.target.value);
    }

    function handleRegister() {
        registerUser(email, password);
    }

    return (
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
            <button onClick={handleRegister}>Register</button>
        </div>
    );
}
