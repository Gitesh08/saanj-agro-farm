"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

const SUN_DIAL_DATA = [
  {
    time: "9:00 AM",
    pillLabel: "9:00 AM · Morning Mist",
    tag: "Morning Mist",
    title: "Dewy Orchard Walks & Poha",
    desc: "Wake to birdsong in the coconut valley, followed by hot kanda-poha and fresh farm-brewed tea.",
    arcPath: "M 40 190 A 160 160 0 0 1 86.86 76.86",
  },
  {
    time: "1:00 PM",
    pillLabel: "1:00 PM · Pool & Rain Dance",
    tag: "Midday Splash",
    title: "Fresh Pool & Music Rain Dance",
    desc: "Cool off in the clear freshwater pool or dance under the rain showers before a hearty chulha lunch.",
    arcPath: "M 86.86 76.86 A 160 160 0 0 1 200 30",
  },
  {
    time: "5:30 PM",
    pillLabel: "5:30 PM · Saanj Golden Hour",
    tag: "Golden Hour",
    title: "Saanj Golden Hour & Kulhad Chai",
    desc: "Amber light spills across the paddy fields as steaming ginger-cardamom chai is poured into clay kulhads on the verandah.",
    arcPath: "M 200 30 A 160 160 0 0 1 313.14 76.86",
  },
  {
    time: "8:30 PM",
    pillLabel: "8:30 PM · Chulha & Bonfire",
    tag: "Starlit Night",
    title: "Chulha Bhakri & Courtyard Bonfire",
    desc: "Gather around crackling wood embers for puffed jowar bhakri, local curries, and quiet stargazing.",
    arcPath: "M 313.14 76.86 A 160 160 0 0 1 360 190",
  },
];

export default function SaanjSunDial() {
  const [activeIndex, setActiveIndex] = useState(2);
  const cardRef = useRef<HTMLDivElement>(null);
  const current = SUN_DIAL_DATA[activeIndex];

  useEffect(() => {
    if (!cardRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      cardRef.current,
      { opacity: 0.4, y: 8 },
      { opacity: 1, y: 0, duration: 0.35, ease: "power2.out" }
    );
  }, [activeIndex]);

  return (
    <section
      id="sundial"
      className="gsap-reveal w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left: Heading + Interactive SVG Sun-Dial */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sunset-terracotta mb-2">
              Rhythm of a Day
            </p>
            <h2 className="font-editorial text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
              The Saanj Sun-Dial
            </h2>
            <p className="text-[15px] text-earthy-teak mt-2">
              Select a twilight arc to see how a day unfolds at the farm.
            </p>
          </div>

          <div className="w-full max-w-md flex flex-col items-center">
            <svg
              aria-label="Saanj Sun-Dial"
              className="w-full h-auto overflow-visible"
              role="group"
              viewBox="0 0 400 215"
            >
              {SUN_DIAL_DATA.map((seg, idx) => {
                const isActive = idx === activeIndex;
                const activeStroke = idx === 2 ? "#C85A32" : "#D99B38";
                return (
                  <path
                    key={seg.time}
                    d={seg.arcPath}
                    fill="none"
                    stroke={isActive ? activeStroke : "#EDE4D5"}
                    strokeWidth={isActive ? 28 : 22}
                    strokeLinecap="butt"
                    className="cursor-pointer transition-all duration-300 hover:opacity-85"
                    onClick={() => setActiveIndex(idx)}
                  />
                );
              })}
              <circle
                cx="200"
                cy="190"
                fill="#D99B38"
                fillOpacity="0.14"
                r="42"
              />
              <circle cx="200" cy="190" fill="#C85A32" r="22" />
              <text
                x="200"
                y="132"
                textAnchor="middle"
                className="fill-roasted-tamarind font-editorial text-[26px] font-medium"
              >
                {current.time}
              </text>
            </svg>
          </div>
        </div>

        {/* Right: Selector List + Sensory Card */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2">
            {SUN_DIAL_DATA.map((seg, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={seg.time}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`px-3.5 py-2.5 rounded-lg text-left border transition-colors cursor-pointer ${
                    isActive
                      ? "bg-starlit-banyan-night text-warm-khadi-ivory border-starlit-banyan-night"
                      : "bg-warm-khadi-ivory text-earthy-teak border-earthy-teak/20 hover:border-earthy-teak/45"
                  }`}
                >
                  <div className="font-mono-label text-[10px] uppercase tracking-wider opacity-75">
                    {seg.time}
                  </div>
                  <div className="text-[13px] font-medium truncate">
                    {seg.tag}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            ref={cardRef}
            className="bg-sandstone-courtyard/80 border border-earthy-teak/15 rounded-xl p-7 flex flex-col gap-2.5"
          >
            <span className="font-mono-label text-[11px] uppercase tracking-[0.1em] text-sunset-terracotta font-medium">
              {current.time} · {current.tag}
            </span>
            <h3 className="font-editorial text-[28px] font-normal leading-[1.2] text-roasted-tamarind">
              {current.title}
            </h3>
            <p className="text-[15px] leading-[1.65] text-earthy-teak">
              {current.desc}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
