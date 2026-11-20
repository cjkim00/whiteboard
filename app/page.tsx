import Link from "next/link";
import LoginPage from "./login/page";
import RegisterPage from "./register/page";

export default function Home() {
  return (
    <main>
      <LoginPage />
      <Link href="/register">Register</Link>
    </main>
  );
}
