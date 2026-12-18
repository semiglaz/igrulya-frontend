"use client";

import { useEffect } from "react";

export default function ScrollMotion() {
  useEffect(() => {
    const root = document.body;
    root.classList.add("motion-ready");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reducedMotion && "IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

      const observe = (scope: ParentNode) => scope.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)").forEach((element) => observer.observe(element));
      observe(document);
      const mutations = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node instanceof HTMLElement) {
          if (node.matches("[data-reveal]:not(.is-visible)")) observer.observe(node);
          observe(node);
        }
      })));
      mutations.observe(document.body, { childList: true, subtree: true });

      let frame = 0;
      const updateParallax = () => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const hero = document.querySelector<HTMLElement>(".hero-visual");
          if (!hero) return;
          const bounds = hero.getBoundingClientRect();
          const offset = Math.max(-18, Math.min(18, (bounds.top - window.innerHeight * .18) * -.035));
          hero.style.setProperty("--parallax-y", `${offset}px`);
        });
      };
      window.addEventListener("scroll", updateParallax, { passive: true });
      updateParallax();

      return () => {
        observer.disconnect();
        mutations.disconnect();
        window.removeEventListener("scroll", updateParallax);
        if (frame) window.cancelAnimationFrame(frame);
        root.classList.remove("motion-ready");
      };
    }

    document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((element) => element.classList.add("is-visible"));
    return () => root.classList.remove("motion-ready");
  }, []);

  return null;
}
