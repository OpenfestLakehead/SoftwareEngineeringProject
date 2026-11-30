import type { Metadata } from "next";
import AuthCard from "@/components/auth/AuthCard";

export const metadata: Metadata = {
  title: "Register | OpenFest",
  description: "Create an OpenFest account to host and attend outdoor events.",
};

export default function RegisterPage() {
  return <AuthCard mode="register" />;
}
