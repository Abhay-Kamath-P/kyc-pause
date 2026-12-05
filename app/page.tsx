import { Checker } from "./checker";
import { PageHeader } from "./page-header";

export default function Home() {
  return (
    <main className="shell">
      <PageHeader current="/" />
      <section className="intro" aria-labelledby="page-title">
        <h1 id="page-title">Pause before<br className="desktop-break" /> you share.</h1>
        <p>Got a bank or KYC message on SMS or WhatsApp? Check what it asks you to do before you act.</p>
      </section>
      <Checker />
    </main>
  );
}
