import Link from "next/link";
import LoginPage from "./login/page";
import RegisterPage from "./register/page";

// Show the login form and a link to register.
export default function Home() {
  return (
    <main>
      <LoginPage />
      <Link href="/register">Register</Link>
    </main>
  );
}
