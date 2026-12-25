"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GallerySlot } from "@/lib/types";
import { photoAlt } from "@/lib/photoAlt";
import Icon from "./Icon";
import { Announce } from "./A11y";

gsap.registerPlugin(ScrollTrigger);

interface GallerySectionProps {
  gallerySlots: GallerySlot[];
}

export default function GallerySection({ gallerySlots }: GallerySectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const parallaxImgRef = useRef<HTMLImageElement>(null);

  const total = gallerySlots.length;
  const activeSlot = gallerySlots[currentIndex] || gallerySlots[0];

  useEffect(() => {
    if (!sectionRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      if (stageRef.current) {
        gsap.from(stageRef.current, {
          scale: 0.97,
          y: 18,
          duration: 0.75,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: stageRef.current,
            start: "top 95%",
            once: true,
          },
        });
      }

      gsap.from(".gallery-thumb", {
        y: 12,
        scale: 0.96,
        duration: 0.45,
        stagger: 0.05,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".gallery-thumbs-row",
          start: "top 96%",
          once: true,
        },
      });

      if (parallaxImgRef.current && stageRef.current) {
        gsap.fromTo(
          parallaxImgRef.current,
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: "none",
            scrollTrigger: {
              trigger: stageRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!slideRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      slideRef.current,
      { opacity: 0.45, scale: 0.99 },
      { opacity: 1, scale: 1, duration: 0.4, ease: "power2.out", clearProps: "transform" }
    );
  }, [currentIndex]);

  const prevSlide = () =>
    setCurrentIndex((i) => (i - 1 + total) % total);
  const nextSlide = () =>
    setCurrentIndex((i) => (i + 1) % total);

  if (!activeSlot) return null;

  return (
    <section
      ref={sectionRef}
      id="gallery"
      className="w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-earthy-teak/15 mb-8">
        <div>
          <p className="font-mono-label text-[0.75rem] uppercase tracking-[0.12em] text-terracotta-ink mb-2 flex items-center gap-1.5">
            <Icon name="photo_library" className="text-[0.9375rem]" />
            <span>Visual Journal</span>
          </p>
          <h2 className="font-editorial text-[2rem] sm:text-[2.5rem] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
            Around the Farmstead
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="font-mono-label text-[0.75rem] text-earthy-teak tabular-nums">
            0{currentIndex + 1} / 0{total}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous photo"
              className="w-11 h-11 rounded-lg border border-earthy-teak/25 bg-warm-khadi-ivory text-roasted-tamarind hover:bg-sandstone-courtyard flex items-center justify-center transition-colors cursor-pointer"
            >
              <Icon name="arrow_back" className="text-[1.125rem]" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next photo"
              className="w-11 h-11 rounded-lg border border-earthy-teak/25 bg-warm-khadi-ivory text-roasted-tamarind hover:bg-sandstone-courtyard flex items-center justify-center transition-colors cursor-pointer"
            >
              <Icon name="arrow_forward" className="text-[1.125rem]" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Image Slider Stage (Pure Photography — No Text Overlay) */}
      <div
        ref={stageRef}
        className="gallery-stage-wrap relative w-full aspect-[16/9] max-h-[540px] rounded-xl overflow-hidden border border-earthy-teak/15 bg-sandstone-courtyard"
      >
        <div ref={slideRef} className="w-full h-full">
          <img
            ref={parallaxImgRef}
            src={activeSlot.url}
            alt={photoAlt(activeSlot)}
            className="w-full h-full object-cover scale-[1.06]"
          />
        </div>
      </div>

      <Announce>
        Photo {gallerySlots.indexOf(activeSlot) + 1} of {total}: {photoAlt(activeSlot)}
      </Announce>

      {/* Thumbnail Selector Strip */}
      <div className="gallery-thumbs-row grid grid-cols-3 sm:grid-cols-6 gap-2.5 mt-4">
        {gallerySlots.map((slot, idx) => {
          const isActive = idx === currentIndex;
          return (
            <button
              key={slot.id}
              type="button"
              aria-label={`Show photo ${idx + 1}: ${photoAlt(slot)}`}
              aria-current={isActive}
              onClick={() => setCurrentIndex(idx)}
              className={`gallery-thumb relative aspect-[16/10] rounded-lg overflow-hidden border transition-all cursor-pointer ${
                isActive
                  ? "border-sunset-terracotta ring-2 ring-sunset-terracotta/40 opacity-100"
                  : "border-earthy-teak/15 opacity-60 hover:opacity-90"
              }`}
            >
              <img
                src={slot.url}
                alt=""
                className="w-full h-full object-cover"
              />
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex justify-center">
        <Link
          href="/gallery"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-earthy-teak/25 bg-warm-khadi-ivory hover:bg-sandstone-courtyard text-roasted-tamarind text-[0.8125rem] font-semibold uppercase tracking-[0.06em] transition-colors"
        >
          <span>Explore More Photos</span>
          <Icon name="arrow_forward" className="text-[1.0625rem]" />
        </Link>
      </div>
    </section>
  );
}
