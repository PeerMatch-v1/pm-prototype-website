import Image from "next/image";
import Link from "next/link";

/** The bar on top of the screens without a menu of their own. */
export function AppHeader() {
  return (
    <header className="pm-on-ink">
      <div className="pm-nav mx-auto min-h-[72px] max-w-[1100px]">
        <Link className="pm-brand" href="/">
          <Image src="/logo.jpeg" alt="" width={36} height={36} />
          PeerMatch
        </Link>
      </div>
    </header>
  );
}
