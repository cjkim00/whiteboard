"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [success, setSuccess] = useState(false);

    const emailInvalid = submitted && !emailPattern.test(email);
    const passwordInvalid = submitted && password.length < 8;
    const confirmationInvalid =
        submitted && (confirmPassword.length === 0 || password !== confirmPassword);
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
            <button onClick={testRegistration}>Register</button>
        </div>
    );
}
