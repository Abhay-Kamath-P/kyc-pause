import Link from "next/link";

export function PageHeader({ current }: { current: "/" | "/practice" }) {
  return (
    <header>
      <div className="brand">
        <span className="brand-mark" aria-hidden="true"><i /><i /></span>
        <span>KYC Pause</span>
      </div>
      <nav className="page-tabs" aria-label="KYC Pause">
        <Link href="/" prefetch={false} aria-current={current === "/" ? "page" : undefined}>Check a message</Link>
        <Link href="/practice" prefetch={false} aria-current={current === "/practice" ? "page" : undefined}>Practice</Link>
      </nav>
    </header>
  );
}
