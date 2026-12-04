"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  getPayoutInformation,
  savePayoutInformation,
} from "@/lib/api/payout";

export default function CreatorPayoutForm() {
  const [fullName, setFullName] = useState("");
  const [interacEmail, setInteracEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadInformation() {
      try {
        const data = await getPayoutInformation();

        setConfigured(data.configured);
        setFullName(data.fullName ?? "");
        setInteracEmail(data.interacEmail ?? "");
        setPhoneNumber(data.phoneNumber ?? "");
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load payout information."
        );
      } finally {
        setLoading(false);
      }
    }

    void loadInformation();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = await savePayoutInformation({
        fullName: fullName.trim(),
        interacEmail: interacEmail.trim(),
        phoneNumber: phoneNumber.trim(),
      });

      setConfigured(data.configured);
      setSuccess("Payout information saved successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save payout information."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-[#EAE5DE] rounded-3xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display-serif text-3xl text-[#1D1B18]">
          Interac Payout Information
        </h2>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            configured
              ? "bg-[#ECFDF5] text-[#047857]"
              : "bg-[#FEF3C7] text-[#B45309]"
          }`}
        >
          {loading
            ? "Loading..."
            : configured
              ? "Configured"
              : "Not Configured"}
        </span>
      </div>

      <p className="text-sm text-[#444655]">
        Provide your Interac e-Transfer information before creating
        a paid event. Payouts are processed manually.
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="text-sm text-green-700">
          {success}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset
          disabled={loading || saving}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <label className="space-y-2 text-sm font-semibold">
            <span>Full Name *</span>
            <input
              type="text"
              required
              maxLength={255}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full rounded-xl border border-[#EAE5DE] p-3 text-sm font-normal"
            />
          </label>

          <label className="space-y-2 text-sm font-semibold">
            <span>Interac Email *</span>
            <input
              type="email"
              required
              maxLength={255}
              value={interacEmail}
              onChange={(e) => setInteracEmail(e.target.value)}
              placeholder="Enter your Interac email"
              className="w-full rounded-xl border border-[#EAE5DE] p-3 text-sm font-normal"
            />
          </label>

          <label className="space-y-2 text-sm font-semibold">
            <span>Phone Number (Optional)</span>
            <input
              type="tel"
              maxLength={30}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="Enter your phone number"
              className="w-full rounded-xl border border-[#EAE5DE] p-3 text-sm font-normal"
            />
          </label>
        </fieldset>

        <button
          type="submit"
          disabled={loading || saving}
          className="rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white px-6 py-3 text-xs font-bold transition-colors disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Payout Information"}
        </button>
      </form>
    </section>
  );
}