import { Suspense } from "react";
import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";

export const metadata: Metadata = {
  title: "Sign In | OpenFest",
  description: "Sign in to manage your outdoor events",
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <AuthCard key="login" mode="login" />
    </Suspense>
  );
}
