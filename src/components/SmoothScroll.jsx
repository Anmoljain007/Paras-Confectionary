import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScroll({ children }) {
  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.1,
    });
    let frameId = 0;
    let running = false;
    let locked = false;

    const updateScroll = () => ScrollTrigger.update();
    lenis.on("scroll", updateScroll);

    const tick = (time) => {
      if (!running || locked || motionPreference.matches || document.visibilityState === "hidden") return;
      lenis.raf(time);
      frameId = window.requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || locked || motionPreference.matches || document.visibilityState === "hidden") return;
      running = true;
      lenis.start();
      frameId = window.requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      window.cancelAnimationFrame(frameId);
      lenis.stop();
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") stop();
      else start();
    };
    const lockScroll = () => {
      locked = true;
      stop();
    };
    const unlockScroll = () => {
      locked = false;
      start();
    };
    const handleMotionPreference = () => {
      if (motionPreference.matches) stop();
      else start();
    };

    start();
    window.requestAnimationFrame(() => ScrollTrigger.refresh());
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("paras:scroll-lock", lockScroll);
    window.addEventListener("paras:scroll-unlock", unlockScroll);
    motionPreference.addEventListener?.("change", handleMotionPreference);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("paras:scroll-lock", lockScroll);
      window.removeEventListener("paras:scroll-unlock", unlockScroll);
      motionPreference.removeEventListener?.("change", handleMotionPreference);
      lenis.off("scroll", updateScroll);
      lenis.destroy();
    };
  }, []);

  return children;
}
