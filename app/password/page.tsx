import { Header } from "@/components/Header";
import { PasswordForm } from "@/components/PasswordForm";

export default function PasswordPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-16"><PasswordForm /></main>
    </>
  );
}
