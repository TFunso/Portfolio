import type { Metadata } from "next";
import { InstallGuide } from "@/components/InstallApp";

export const metadata: Metadata = {
  title: "Get the app",
  description: "Add Bible Quiz Master to your phone's home screen. No app store needed.",
};

export default function InstallPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Get the app</h1>
        <p className="mt-2 muted">Bible Quiz Master goes straight onto your home screen with its own icon. It’s free to add and there’s no app store to visit.</p>
      </div>
      <InstallGuide />
    </div>
  );
}
