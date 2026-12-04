type Person = {
  skin: string;
  hair: string;
  look: "short" | "long" | "curly" | "bun" | "beard";
  glasses?: boolean;
  onNavy?: boolean;
};

type Article = {
  place: React.CSSProperties;
  title: [string, string];
  author: Person & { name: string };
  reviewer: Person & { name: string; match: string; card: string };
};

const NAVY = "#1D3557";
const SKY = "#A9C6F5";
const OCHRE = "#E0A030";

// Invented people and articles.
export const ARTICLES: Article[] = [
  {
    place: { left: "2%", top: 88, transform: "rotate(-9deg)" },
    title: ["Graph models for", "protein binding"],
    author: { name: "Alvarez et al.", skin: "#C68A5E", hair: "#2A1C16", look: "long", onNavy: true },
    reviewer: { name: "Okafor", match: "94%", card: "#1F4FD0", skin: "#7A4A30", hair: "#1E1512", look: "curly" },
  },
  {
    place: { right: "1.5%", top: 92, transform: "rotate(7deg)" },
    title: ["Soil carbon after", "forest fires"],
    author: { name: "Haddad et al.", skin: "#D3A07A", hair: "#231915", look: "beard", onNavy: true },
    reviewer: { name: "Reyes", match: "91%", card: "#7B2D3B", skin: "#D9A178", hair: "#3A2A20", look: "beard", onNavy: true },
  },
  {
    place: { left: "6.5%", top: 372, transform: "rotate(5deg)" },
    title: ["Sleep and memory", "in older adults"],
    author: { name: "Moreau et al.", skin: "#F1CDB0", hair: "#9A4E2A", look: "bun" },
    reviewer: { name: "Raman", match: "90%", card: "#1E5A46", skin: "#A9704A", hair: "#1B1513", look: "long" },
  },
  {
    place: { right: "6%", top: 368, transform: "rotate(-7deg)" },
    title: ["How cities adapt", "to extreme heat"],
    author: { name: "Rossi et al.", skin: "#E2B08A", hair: "#4A2E20", look: "curly", onNavy: true },
    reviewer: { name: "Sato", match: "89%", card: OCHRE, skin: "#EBC39C", hair: "#7E858F", look: "short", glasses: true, onNavy: true },
  },
  {
    place: { left: "-8.5%", top: 610, transform: "rotate(-6deg)" },
    title: ["Reading habits in", "first-year pupils"],
    author: { name: "Weber et al.", skin: "#F3D2B8", hair: "#A9AEB6", look: "short", glasses: true },
    reviewer: { name: "Ferreira", match: "87%", card: "#5B3A63", skin: "#C98F66", hair: "#5A3220", look: "bun", glasses: true, onNavy: true },
  },
  {
    place: { right: "-8%", top: 616, transform: "rotate(8deg)" },
    title: ["Low-cost sensors", "for clean water"],
    author: { name: "Diallo et al.", skin: "#6B432C", hair: "#17110F", look: "curly", onNavy: true },
    reviewer: { name: "Brandt", match: "86%", card: NAVY, skin: "#F0C8A8", hair: "#B8782F", look: "short" },
  },
];

const CURLS = [
  [64, 84, 17],
  [62, 62, 18],
  [78, 44, 19],
  [100, 37, 20],
  [122, 44, 19],
  [138, 62, 18],
  [136, 84, 17],
];

export const background = (person: Person) => (person.onNavy ? NAVY : SKY);

export function Face({ skin, hair, look, glasses, onNavy }: Person) {
  return (
    <>
      {look === "long" && (
        <path d="M58 90C54 46 78 34 100 34C124 34 146 46 142 90C142 124 150 140 146 160H54C50 140 58 124 58 90Z" fill={hair} />
      )}
      {look === "bun" && <circle cx="100" cy="32" r="17" fill={hair} />}
      {look === "curly" &&
        CURLS.map(([cx, cy, r]) => <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} fill={hair} />)}
      <path d="M22 224C22 172 60 154 86 150H114C140 154 178 172 178 224Z" fill={onNavy ? "#D5E0F0" : OCHRE} />
      <path d="M86 118H114V160C108 170 92 170 86 160Z" fill={skin} />
      <path d="M86 130C94 138 106 138 114 130V140C106 146 94 146 86 140Z" fill="#000" opacity=".13" />
      <ellipse cx="100" cy="93" rx="35" ry="41" fill={skin} />
      {look === "beard" && (
        <path d="M66 96C67 128 82 138 100 138C118 138 133 128 134 96C128 110 116 110 100 110C84 110 72 110 66 96Z" fill={hair} />
      )}
      <path
        d={
          look === "curly"
            ? "M66 86C64 62 80 52 100 52C120 52 136 62 134 86C128 74 116 68 100 68C84 68 72 74 66 86Z"
            : "M62 96C56 50 76 40 102 40C130 40 144 54 138 96C134 80 128 72 116 68C98 74 76 72 70 78C65 84 64 90 62 96Z"
        }
        fill={hair}
      />
      <circle cx="86" cy="92" r="3.2" fill="#1B1513" />
      <circle cx="114" cy="92" r="3.2" fill="#1B1513" />
      {glasses && (
        <g fill="none" stroke="#14213A" strokeWidth="2.6">
          <circle cx="86" cy="92" r="11" />
          <circle cx="114" cy="92" r="11" />
          <path d="M97 92h6" />
        </g>
      )}
      <path d="M91 117q9 7 18 0" fill="none" stroke={look === "beard" ? "#fff" : "#5C2A20"} strokeWidth="2.8" strokeLinecap="round" />
    </>
  );
}

/** Articles around the hero text, each paired with a reviewer. */
export function HeroArticles() {
  return ARTICLES.map(({ place, title, author, reviewer }) => {
    const authorClip = `article-author-${reviewer.name}`;
    const reviewerClip = `article-reviewer-${reviewer.name}`;
    const cardText = reviewer.card === OCHRE ? "#14213A" : "#fff";
    return (
      <svg key={reviewer.name} className="lp-article" style={place} viewBox="0 0 232 290" aria-hidden="true">
        <rect width="202" height="262" rx="2" fill="#fff" stroke="#B9C5D6" />
        <g fill="#14213A" fontSize="19">
          <text x="18" y="34">{title[0]}</text>
          <text x="18" y="57">{title[1]}</text>
        </g>
        <clipPath id={authorClip}>
          <circle cx="30" cy="84" r="13" />
        </clipPath>
        <circle cx="30" cy="84" r="13" fill={background(author)} />
        <g clipPath={`url(#${authorClip})`}>
          <g transform="translate(10.303 64.303) scale(.19697)">
            <Face {...author} />
          </g>
        </g>
        <text x="50" y="89" fontSize="14" fill="#1F4FD0">{author.name}</text>
        <path
          d="M18 118H184M18 132H176M18 146H184M18 160H96M18 174H90M18 188H96M18 202H84M18 216H96M18 230H70"
          stroke="#CBD4E1"
          strokeWidth="5"
        />
        <g transform="translate(106 140) rotate(5)">
          <clipPath id={reviewerClip}>
            <rect width="122" height="88" />
          </clipPath>
          <rect width="122" height="146" rx="4" fill={reviewer.card} />
          <rect width="122" height="88" fill={background(reviewer)} />
          <g clipPath={`url(#${reviewerClip})`}>
            <g transform="translate(10 -2) scale(.51)">
              <Face {...reviewer} />
            </g>
          </g>
          <text x="10" y="108" fontSize="15" fill={cardText}>{reviewer.name}</text>
          <text x="10" y="136" fontSize="27" fill={cardText}>{reviewer.match}</text>
        </g>
      </svg>
    );
  });
}
