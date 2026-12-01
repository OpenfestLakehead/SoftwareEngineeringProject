import { Suspense } from "react";
import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";

export const metadata: Metadata = {
  title: "Register | OpenFest",
  description: "Create an OpenFest account to host and attend outdoor events.",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <AuthCard key="register" mode="register" />
    </Suspense>
  );
}
