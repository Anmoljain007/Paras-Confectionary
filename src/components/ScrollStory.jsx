import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SmartImage from "./SmartImage.jsx";

gsap.registerPlugin(ScrollTrigger);

const storyBeats = [
  { number: "01", kicker: "THE FIRST LAYER", title: "A little wonder\nbegins with the best.", body: "It starts with thoughtful ingredients: real chocolate, fresh fruit, slow-whipped cream and recipes worth sharing.", note: "SOURCED WITH CARE", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=1100&q=88", imageAlt: "Glossy chocolate dessert" },
  { number: "02", kicker: "THE ART OF MAKING", title: "Made slowly.\nRemembered forever.", body: "Our bakers bring patience to every fold, layer and finish. The details are small. The feeling is anything but.", note: "CRAFTED FRESH", image: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1100&q=88", imageAlt: "Freshly baked pastry" },
  { number: "03", kicker: "THE SWEET MOMENT", title: "The best things\nare meant to be shared.", body: "From quiet afternoons to once-in-a-lifetime celebrations, there's a little Paras magic for every moment.", note: "MADE TO MAKE YOU SMILE", image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=1100&q=88", imageAlt: "Layered celebration cake" }
];

export default function ScrollStory() {
  const sectionRef = useRef(null);
  const panelsRef = useRef([]);
  const imagesRef = useRef([]);
  const [reduceMotion, setReduceMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event) => setReduceMotion(event.matches);
    media.addEventListener?.("change", updatePreference);
    return () => media.removeEventListener?.("change", updatePreference);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    if (reduceMotion) return undefined;
    const ctx = gsap.context(() => {
      const panels = panelsRef.current.filter(Boolean);
      const images = imagesRef.current.filter(Boolean);
      gsap.set(panels, { autoAlpha: 0, y: 28 });
      gsap.set(images, { autoAlpha: 0, scale: 1.04 });
      gsap.set(panels[0], { autoAlpha: 1, y: 0 });
      gsap.set(images[0], { autoAlpha: 1, scale: 1 });
      const timeline = gsap.timeline({ scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.8 } });
      timeline.to(panels[0], { autoAlpha: 0, y: -20, duration: 0.75 }, 0.4)
        .to(images[0], { autoAlpha: 0, scale: 1.08, duration: 0.75 }, 0.4)
        .fromTo(panels[1], { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.75 }, 0.85)
        .fromTo(images[1], { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 0.75 }, 0.85)
        .to(panels[1], { autoAlpha: 0, y: -20, duration: 0.75 }, 1.55)
        .to(images[1], { autoAlpha: 0, scale: 1.08, duration: 0.75 }, 1.55)
        .fromTo(panels[2], { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.75 }, 2.0)
        .fromTo(images[2], { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 0.75 }, 2.0);
    }, section);
    return () => ctx.revert();
  }, [reduceMotion]);

  return <section className={`scroll-story ${reduceMotion ? "scroll-story-reduced" : ""}`} id="story" ref={sectionRef} aria-label="The Paras story">
    <div className="story-sticky"><div className="story-grain" />
      <div className="story-intro"><span className="eyebrow"><i /> THE PARAS WAY</span><h2>Good things take<br /><em>a little magic.</em></h2><p>Scroll to discover the craft behind every little celebration.</p><div className="story-scroll-cue"><span /> KEEP SCROLLING</div></div>
      <div className="story-cake-wrap story-image-stage">
        <div className="story-orbit story-orbit-one" /><div className="story-orbit story-orbit-two" />
        {storyBeats.map((beat, index) => <SmartImage key={beat.number} ref={(node) => { imagesRef.current[index] = node; }} className={`story-editorial-image story-image-${index + 1}`} src={beat.image} alt={beat.imageAlt} loading="lazy" />)}
        <span className="story-float-label label-top">SMALL BATCH · 01</span><span className="story-float-label label-bottom">FINISHED BY HAND · 03</span>
      </div>
      <div className="story-copy-stack">{storyBeats.map((beat, index) => <article className={`story-copy-panel panel-${index + 1}`} key={beat.number} ref={(node) => { panelsRef.current[index] = node; }}><span className="story-number">{beat.number} / 03</span><span className="eyebrow">{beat.kicker}</span><h3>{beat.title.split("\n").map((line) => <span key={line}>{line}</span>)}</h3><p>{beat.body}</p><span className="story-note">✦ &nbsp; {beat.note}</span></article>)}</div>
    </div>
  </section>;
}
