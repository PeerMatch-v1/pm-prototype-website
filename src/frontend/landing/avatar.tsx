import Image from "next/image";

export type Portrait = { photo: string } | { initials: string };

/** A person's photo, or their initials when there is none. */
export function Avatar({ portrait }: { portrait: Portrait }) {
  if ("photo" in portrait) return <Image className="lp-av" src={portrait.photo} alt="" width={38} height={38} />;
  return <span className="lp-av">{portrait.initials}</span>;
}
