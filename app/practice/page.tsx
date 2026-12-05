import type { Metadata } from "next";
import { PageHeader } from "../page-header";
import { Practice } from "./practice";

export const metadata: Metadata = { title: "Practice | KYC Pause" };

export default function PracticePage() {
  return (
    <main className="shell">
      <PageHeader current="/practice" />
      <section className="intro" aria-labelledby="page-title">
        <h1 id="page-title">Practice</h1>
        <p>Choose what you’d do next in three fictional banking messages.</p>
      </section>
      <Practice />
    </main>
  );
}
