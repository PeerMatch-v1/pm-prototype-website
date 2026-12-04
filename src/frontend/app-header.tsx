import Image from "next/image";
import Link from "next/link";

/** The bar on top of every screen except the landing page. */
export function AppHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="pm-on-ink">
      <div className="pm-nav mx-auto min-h-[72px] flex-wrap max-w-[1100px]">
        <Link className="pm-brand mr-auto" href="/">
          <Image src="/logo.jpeg" alt="" width={36} height={36} />
          PeerMatch
        </Link>
        {children}
      </div>
    </header>
  );
}
