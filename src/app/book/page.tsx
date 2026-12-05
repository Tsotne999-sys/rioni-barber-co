import type { Metadata } from "next";
import BookingWizard from "@/components/BookingWizard";

export const metadata: Metadata = { title: "Book an appointment | Rioni Barber Co." };

export default function BookPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <h1 className="font-display text-4xl">Book an appointment</h1>
      <p className="mt-2 text-neutral-400">Takes less than a minute.</p>
      <BookingWizard />
    </div>
  );
}
