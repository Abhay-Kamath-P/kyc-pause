import { Checker } from "./checker";

export default function Home() {
  return (
    <main className="shell">
      <header className="brand">
        <span className="brand-mark" aria-hidden="true"><i /><i /></span>
        <span>KYC Pause</span>
      </header>
      <section className="intro" aria-labelledby="page-title">
        <h1 id="page-title">Pause before<br className="desktop-break" /> you share.</h1>
        <p>Got a bank or KYC message on SMS or WhatsApp? Check what it asks you to do before you act.</p>
      </section>
      <Checker />
    </main>
  );
}
