export default function SectionHeading({ eyebrow, title, description, light = false, align = "center" }) {
  return <div className={`section-heading ${light ? "is-light" : ""} align-${align}`} data-reveal>
    {eyebrow && <span className="eyebrow"><i /> {eyebrow}</span>}
    <h2>{title}</h2>
    {description && <p>{description}</p>}
    <span className="heading-flourish">✦ ───────── ✦</span>
  </div>;
}
