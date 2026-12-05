import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ARTICLES } from "./hero-articles";
import { Reveal } from "./reveal";

const INK = "#14213A";
const SHORTLIST = ARTICLES.slice(0, 3).map(({ reviewer }, index) => ({
  ...reviewer,
  y: 30 + index * 45,
  bar: 116 - index * 22,
}));

/** A manuscript drops into the upload area. */
function SubmitScene() {
  return (
    <>
      <rect
        x="74"
        y="14"
        width="92"
        height="122"
        rx="12"
        fill="#F4F4F2"
        stroke="#8B95A8"
        strokeWidth="2"
        strokeDasharray="6 5"
      />
      <g className="lp-how__drop">
        <rect x="87" y="26" width="66" height="98" rx="4" fill="#fff" stroke={INK} strokeWidth="2" />
        <path d="M97 42H137" stroke={INK} strokeWidth="5" />
        <path d="M97 58H143M97 70H143M97 82H143M97 94H123" stroke="#C3CCD9" strokeWidth="4" />
      </g>
      <g className="lp-how__done">
        <circle cx="158" cy="122" r="15" fill="#138A5B" stroke={INK} strokeWidth="2" />
        <path d="M151 122l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3" />
      </g>
    </>
  );
}

/** Reviewers line up by how well they match. */
function ShortlistScene() {
  return (
    <>
      <clipPath id="how-face">
        <circle cx="100" cy="100" r="66" />
      </clipPath>
      {SHORTLIST.map((reviewer, index) => (
        <g key={reviewer.name} className="lp-how__row" style={{ "--row": index } as CSSProperties}>
          <g transform={`translate(10 ${reviewer.y - 26}) scale(.26)`}>
            <image href={reviewer.photo} x="34" y="34" width="132" height="132" clipPath="url(#how-face)" />
          </g>
          <rect
            className="lp-how__bar"
            x="64"
            y={reviewer.y - 8}
            width={reviewer.bar}
            height="16"
            rx="4"
            fill={reviewer.card}
          />
          <text x={72 + reviewer.bar} y={reviewer.y + 6} fontSize="16" fill={INK}>
            {reviewer.match}
          </text>
        </g>
      ))}
    </>
  );
}

/** The invitation slides into its envelope and is sent. */
function InviteScene() {
  return (
    <>
      <path d="M62 62L120 22L178 62V130H62Z" fill="#7FA8F0" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <g className="lp-how__drop">
        <rect x="76" y="32" width="88" height="80" rx="4" fill="#fff" stroke={INK} strokeWidth="2" />
        <path d="M88 48H128" stroke={INK} strokeWidth="5" />
        <path d="M88 62H152M88 73H152" stroke="#C3CCD9" strokeWidth="4" />
      </g>
      <path d="M62 62L120 102L178 62V130H62Z" fill="#A9C8FF" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <g className="lp-how__done">
        <rect x="146" y="112" width="62" height="28" rx="14" fill="#138A5B" stroke={INK} strokeWidth="2" />
        <text x="177" y="131" fontSize="14" fill="#fff" textAnchor="middle">
          Sent
        </text>
      </g>
    </>
  );
}

function Step({
  place,
  title,
  scene,
  children,
}: {
  place: number;
  title: string;
  scene: ReactNode;
  children: ReactNode;
}) {
  return (
    <li style={{ "--step": place } as CSSProperties}>
      <Reveal>
        <div className="lp-how__scene">
          <svg viewBox="0 0 240 150" aria-hidden="true">
            {scene}
          </svg>
        </div>
        <b>{title}</b>
        <p>{children}</p>
      </Reveal>
    </li>
  );
}

export function HowItWorks() {
  return (
    <section className="lp-how" id="how-it-works">
      <div className="lp-head">
        <h2>From manuscript to invitation in three steps</h2>
      </div>
      <ol>
        <Step place={0} title="Submit" scene={<SubmitScene />}>
          Type or paste the title, abstract and keywords, or upload a PDF.
        </Step>
        <Step place={1} title="Review the shortlist" scene={<ShortlistScene />}>
          Ranked reviewers on a map, each with the reasons behind the match.
        </Step>
        <Step place={2} title="Invite" scene={<InviteScene />}>
          Invitations go out from your own editorial address.
        </Step>
      </ol>
      <p className="lp-how__more">
        <Link href="/how-it-works">See how PeerMatch is built →</Link>
      </p>
    </section>
  );
}
