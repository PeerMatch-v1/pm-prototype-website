type Article = {
  place: React.CSSProperties;
  title: [string, string];
  author: string;
  reviewer: { name: string; match: string; card: string; photo: string };
};

const OCHRE = "#E0A030";

// Invented people and articles. The photos are generated.
export const ARTICLES: Article[] = [
  {
    place: { left: "2%", top: 80, transform: "rotate(-9deg)" },
    title: ["Graph models for", "protein binding"],
    author: "Alvarez et al.",
    reviewer: { name: "Okafor", match: "94%", card: "#1F4FD0", photo: "/landing/people/okafor.webp" },
  },
  {
    place: { right: "2%", top: 84, transform: "rotate(7deg)" },
    title: ["Soil carbon after", "forest fires"],
    author: "Haddad et al.",
    reviewer: { name: "Reyes", match: "91%", card: "#7B2D3B", photo: "/landing/people/reyes.webp" },
  },
  {
    place: { left: "max(.5%, 50% - 515px)", top: 274, transform: "rotate(5deg)" },
    title: ["Sleep and memory", "in older adults"],
    author: "Moreau et al.",
    reviewer: { name: "Raman", match: "90%", card: "#1E5A46", photo: "/landing/people/raman.webp" },
  },
  {
    place: { right: "max(.5%, 50% - 515px)", top: 270, transform: "rotate(-7deg)" },
    title: ["How cities adapt", "to extreme heat"],
    author: "Rossi et al.",
    reviewer: { name: "Sato", match: "89%", card: OCHRE, photo: "/landing/people/sato.webp" },
  },
  {
    place: { left: "2%", top: 466, transform: "rotate(-6deg)" },
    title: ["Reading habits in", "first-year pupils"],
    author: "Weber et al.",
    reviewer: { name: "Ferreira", match: "87%", card: "#5B3A63", photo: "/landing/people/ferreira.webp" },
  },
  {
    place: { right: "2%", top: 468, transform: "rotate(8deg)" },
    title: ["Low-cost sensors", "for clean water"],
    author: "Diallo et al.",
    reviewer: { name: "Brandt", match: "86%", card: "#1D3557", photo: "/landing/people/brandt.webp" },
  },
];

/** Articles around the hero text, each paired with a reviewer. */
export function HeroArticles() {
  return ARTICLES.map(({ place, title, author, reviewer }) => {
    const reviewerClip = `article-reviewer-${reviewer.name}`;
    const cardText = reviewer.card === OCHRE ? "#14213A" : "#fff";
    return (
      <svg key={reviewer.name} className="lp-article" style={place} viewBox="0 0 232 290" aria-hidden="true">
        <rect width="202" height="262" rx="2" fill="#fff" stroke="#B9C5D6" />
        <g fill="#14213A" fontSize="19">
          <text x="18" y="34">{title[0]}</text>
          <text x="18" y="57">{title[1]}</text>
        </g>
        <text x="18" y="84" fontSize="14" fill="#1F4FD0">{author}</text>
        <path
          d="M18 118H184M18 132H176M18 146H184M18 160H96M18 174H90M18 188H96M18 202H84M18 216H96M18 230H70"
          stroke="#CBD4E1"
          strokeWidth="5"
        />
        <g transform="translate(106 124) rotate(5)">
          <clipPath id={reviewerClip}>
            <rect width="122" height="104" />
          </clipPath>
          <rect width="122" height="162" rx="4" fill={reviewer.card} />
          <image href={reviewer.photo} width="122" height="122" clipPath={`url(#${reviewerClip})`} />
          <text x="10" y="124" fontSize="15" fill={cardText}>{reviewer.name}</text>
          <text x="10" y="152" fontSize="27" fill={cardText}>{reviewer.match}</text>
        </g>
      </svg>
    );
  });
}
