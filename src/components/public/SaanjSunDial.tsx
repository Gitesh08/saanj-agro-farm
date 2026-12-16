"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GallerySlot } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

interface SaanjSunDialProps {
  gallerySlots?: GallerySlot[];
}

const CX = 190;
const CY = 158;
const ORBIT_R = 104;
const INNER_R = 78;
const START_DEG = 164;
const END_DEG = 16;
const SWEEP_DEG = START_DEG - END_DEG;
const ARC_LENGTH = (ORBIT_R * SWEEP_DEG * Math.PI) / 180;

function polarPoint(deg: number, radius = ORBIT_R) {
  const rad = (deg * Math.PI) / 180;
  return {
    x: Number((CX + radius * Math.cos(rad)).toFixed(2)),
    y: Number((CY - radius * Math.sin(rad)).toFixed(2)),
  };
}

const ORBIT_START = polarPoint(START_DEG);
const ORBIT_END = polarPoint(END_DEG);
const ORBIT_ARC_PATH = `M ${ORBIT_START.x} ${ORBIT_START.y} A ${ORBIT_R} ${ORBIT_R} 0 0 1 ${ORBIT_END.x} ${ORBIT_END.y}`;

const INNER_START = polarPoint(START_DEG, INNER_R);
const INNER_END = polarPoint(END_DEG, INNER_R);
const INNER_ARC_PATH = `M ${INNER_START.x} ${INNER_START.y} A ${INNER_R} ${INNER_R} 0 0 1 ${INNER_END.x} ${INNER_END.y}`;

const DEGREE_TICKS = Array.from({ length: 19 }, (_, i) => {
  const deg = START_DEG - (i * SWEEP_DEG) / 18;
  const isMajor = i % 6 === 0;
  const p1 = polarPoint(deg, ORBIT_R + 4);
  const p2 = polarPoint(deg, ORBIT_R + (isMajor ? 10 : 7));
  return { deg, isMajor, p1, p2 };
});

interface TimeTheme {
  shellBg: string;
  shellBorder: string;
  dialBg: string;
  dialBorder: string;
  cardBg: string;
  cardBorder: string;
  titleColor: string;
  bodyColor: string;
  eyebrowColor: string;
  tabBarBg: string;
  tabActiveBg: string;
  tabActiveText: string;
  tabInactiveText: string;
  horizonStroke: string;
  tickStroke: string;
  trackStroke: string;
  inactiveLabelClass: string;
  activeLabelClass: string;
  dialTimeClass: string;
}

const SUN_DIAL_DATA = [
  {
    id: "morning" as const,
    time: "9:00 AM",
    tabLabel: "9 AM",
    arcLabel: "9 AM",
    labelAnchor: "end" as const,
    tag: "Morning Mist",
    title: "Orchard Walks & Hot Chai",
    desc: "Wake to coastal birdsong under swaying coconut palms, followed by hot kanda-poha and farm-brewed tea.",
    slotId: "slot-02",
    angleDeg: 158,
    accentColor: "#556B45",
    celestial: "morning-sun" as const,
    theme: {
      shellBg: "bg-[#EAEFE4]/80",
      shellBorder: "border-[#556B45]/20",
      dialBg: "bg-[#F7FAF3]",
      dialBorder: "border-[#556B45]/15",
      cardBg: "bg-[#FAFDF7]",
      cardBorder: "border-[#556B45]/15",
      titleColor: "text-[#1E281A]",
      bodyColor: "text-[#4D5C46]",
      eyebrowColor: "text-[#556B45]",
      tabBarBg: "bg-[#E4ECD9]/85 border-[#556B45]/15",
      tabActiveBg: "bg-[#3E5231]",
      tabActiveText: "text-[#F7FAF3]",
      tabInactiveText: "text-[#4D5C46] hover:text-[#1E281A]",
      horizonStroke: "#556B45",
      tickStroke: "#556B45",
      trackStroke: "#DCE5D2",
      inactiveLabelClass: "fill-[#556B45]/65",
      activeLabelClass: "fill-[#1E281A] font-semibold",
      dialTimeClass: "fill-[#1E281A]",
    } satisfies TimeTheme,
  },
  {
    id: "midday" as const,
    time: "1:00 PM",
    tabLabel: "1 PM",
    arcLabel: "1 PM",
    labelAnchor: "middle" as const,
    tag: "Afternoon Splash",
    title: "Freshwater Pool & Rain Dance",
    desc: "Cool off in our well-fed swimming pool or dance under open-air rain showers before wood-fired lunch.",
    slotId: "slot-03",
    angleDeg: 112,
    accentColor: "#D99B38",
    celestial: "noon-sun" as const,
    theme: {
      shellBg: "bg-[#F6ECDA]/85",
      shellBorder: "border-[#D99B38]/30",
      dialBg: "bg-[#FFFBF2]",
      dialBorder: "border-[#D99B38]/25",
      cardBg: "bg-[#FFFDFA]",
      cardBorder: "border-[#D99B38]/20",
      titleColor: "text-[#2A2013]",
      bodyColor: "text-[#6B573D]",
      eyebrowColor: "text-[#B87B1B]",
      tabBarBg: "bg-[#F0E2C6]/85 border-[#D99B38]/25",
      tabActiveBg: "bg-[#B87B1B]",
      tabActiveText: "text-[#FFFDF8]",
      tabInactiveText: "text-[#6B573D] hover:text-[#2A2013]",
      horizonStroke: "#9E783A",
      tickStroke: "#9E783A",
      trackStroke: "#EFE2C8",
      inactiveLabelClass: "fill-[#7D633A]/70",
      activeLabelClass: "fill-[#2A2013] font-semibold",
      dialTimeClass: "fill-[#2A2013]",
    } satisfies TimeTheme,
  },
  {
    id: "dusk" as const,
    time: "5:30 PM",
    tabLabel: "5:30 PM",
    arcLabel: "5:30 PM",
    labelAnchor: "start" as const,
    tag: "Golden Dusk",
    title: "Saanj Dusk & Evening Chai",
    desc: "Amber twilight settles across the paddy fields with cool breezes from Nandgaon Beach and hot evening chai.",
    slotId: "slot-01",
    angleDeg: 62,
    accentColor: "#C85A32",
    celestial: "sunset-sun" as const,
    theme: {
      shellBg: "bg-[#F4E3D6]/85",
      shellBorder: "border-[#C85A32]/25",
      dialBg: "bg-[#FCF6F0]",
      dialBorder: "border-[#C85A32]/20",
      cardBg: "bg-[#FFFAF5]",
      cardBorder: "border-[#C85A32]/18",
      titleColor: "text-[#291913]",
      bodyColor: "text-[#6B4E42]",
      eyebrowColor: "text-[#C85A32]",
      tabBarBg: "bg-[#ECD5C5]/85 border-[#C85A32]/20",
      tabActiveBg: "bg-[#C85A32]",
      tabActiveText: "text-white",
      tabInactiveText: "text-[#6B4E42] hover:text-[#291913]",
      horizonStroke: "#A85D43",
      tickStroke: "#A85D43",
      trackStroke: "#EDD6C6",
      inactiveLabelClass: "fill-[#7A5142]/70",
      activeLabelClass: "fill-[#291913] font-semibold",
      dialTimeClass: "fill-[#291913]",
    } satisfies TimeTheme,
  },
  {
    id: "night" as const,
    time: "8:30 PM",
    tabLabel: "8:30 PM",
    arcLabel: "8:30 PM",
    labelAnchor: "start" as const,
    tag: "Starlit Night",
    title: "Chulha Bhakri & Bonfire",
    desc: "Gather around wood embers for puffed jowar bhakri, local seafood curries, and quiet stargazing.",
    slotId: "slot-06",
    angleDeg: 22,
    accentColor: "#E8BA6B",
    celestial: "moon" as const,
    theme: {
      shellBg: "bg-[#1A1614]",
      shellBorder: "border-[#EDE4D5]/15",
      dialBg: "bg-[#241E1B]",
      dialBorder: "border-[#EDE4D5]/12",
      cardBg: "bg-[#241E1B]",
      cardBorder: "border-[#EDE4D5]/12",
      titleColor: "text-[#F7F2EA]",
      bodyColor: "text-[#DDD2C2]/80",
      eyebrowColor: "text-[#E8BA6B]",
      tabBarBg: "bg-[#161210] border-[#EDE4D5]/12",
      tabActiveBg: "bg-[#E8BA6B]",
      tabActiveText: "text-[#1B1714]",
      tabInactiveText: "text-[#DDD2C2]/65 hover:text-[#F7F2EA]",
      horizonStroke: "#EDE4D5",
      tickStroke: "#EDE4D5",
      trackStroke: "#3A312C",
      inactiveLabelClass: "fill-[#DDD2C2]/55",
      activeLabelClass: "fill-[#F7F2EA] font-semibold",
      dialTimeClass: "fill-[#F7F2EA]",
    } satisfies TimeTheme,
  },
];

function CelestialVector({
  mode,
  accentColor,
}: {
  mode: "morning-sun" | "noon-sun" | "sunset-sun" | "moon";
  accentColor: string;
}) {
  if (mode === "moon") {
    return (
      <g>
        <circle r="15" fill="#E8BA6B" fillOpacity="0.18" />
        <circle
          r="11"
          fill="#241E1B"
          stroke="#E8BA6B"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        {/* Crisp Crescent Moon */}
        <path
          d="M 2.5 -6.2 A 6.6 6.6 0 1 0 6.5 4.4 A 5.2 5.2 0 1 1 2.5 -6.2 Z"
          fill="#F7F2EA"
        />
        {/* Tiny Evening Stars */}
        <circle cx="5.2" cy="-3.8" r="1" fill="#E8BA6B" />
        <circle cx="-5.5" cy="-4.5" r="0.7" fill="#E8BA6B" opacity="0.8" />
      </g>
    );
  }

  if (mode === "sunset-sun") {
    return (
      <g>
        <circle r="15" fill={accentColor} fillOpacity="0.2" />
        {/* Warm Horizon Sunset Sun */}
        <circle
          r="9.5"
          fill="#FFF8F2"
          stroke={accentColor}
          strokeWidth="1.4"
        />
        <circle r="5.5" fill={accentColor} />
        {/* Dusk Horizon Line + Warm Rays */}
        <line
          x1="-7"
          y1="6.5"
          x2="7"
          y2="6.5"
          stroke={accentColor}
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <line
          x1="0"
          y1="-12.5"
          x2="0"
          y2="-10.5"
          stroke={accentColor}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="-8.8"
          y1="-8.8"
          x2="-7.2"
          y2="-7.2"
          stroke={accentColor}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <line
          x1="8.8"
          y1="-8.8"
          x2="7.2"
          y2="-7.2"
          stroke={accentColor}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>
    );
  }

  // Morning & Noon Sun Vector with radial rays
  const rayLen = mode === "noon-sun" ? 13 : 11.8;
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <g>
      <circle r="15" fill={accentColor} fillOpacity="0.18" />
      {rays.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = Number((8.5 * Math.cos(rad)).toFixed(2));
        const y1 = Number((8.5 * Math.sin(rad)).toFixed(2));
        const x2 = Number((rayLen * Math.cos(rad)).toFixed(2));
        const y2 = Number((rayLen * Math.sin(rad)).toFixed(2));
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={accentColor}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        );
      })}
      <circle r="6.5" fill={accentColor} stroke="#FFFFFF" strokeWidth="1.5" />
    </g>
  );
}

export default function SaanjSunDial({ gallerySlots = [] }: SaanjSunDialProps) {
  const [activeIndex, setActiveIndex] = useState(2);
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<SVGGElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const angleState = useRef<{ deg: number }>({
    deg: SUN_DIAL_DATA[2].angleDeg,
  });
  const hasEnteredRef = useRef(false);

  const current = SUN_DIAL_DATA[activeIndex];
  const t = current.theme;

  const resolvePhoto = (slotId: string) =>
    gallerySlots.find((s) => s.id === slotId)?.url ||
    gallerySlots[0]?.url ||
    "https://res.cloudinary.com/db7h39kx9/image/upload/v1796128064/unnamed_15_eccaxl.webp";

  const applyOrbPosition = (deg: number) => {
    const pos = polarPoint(deg);
    if (orbRef.current) {
      orbRef.current.setAttribute(
        "transform",
        `translate(${pos.x}, ${pos.y})`
      );
    }
    if (trailRef.current) {
      const progress = Math.max(
        0,
        Math.min(1, (START_DEG - deg) / SWEEP_DEG)
      );
      trailRef.current.style.strokeDashoffset = `${ARC_LENGTH * (1 - progress)}`;
    }
  };

  useEffect(() => {
    if (!sectionRef.current) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduced) {
      applyOrbPosition(SUN_DIAL_DATA[activeIndex].angleDeg);
      hasEnteredRef.current = true;
      return;
    }

    const ctx = gsap.context(() => {
      gsap.from(".sundial-head-item", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 84%",
          once: true,
        },
      });

      gsap.from(".sundial-frame", {
        y: 18,
        scale: 0.985,
        duration: 0.65,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".sundial-frame",
          start: "top 95%",
          once: true,
        },
      });

      angleState.current.deg = START_DEG;
      applyOrbPosition(START_DEG);

      gsap.to(angleState.current, {
        deg: SUN_DIAL_DATA[2].angleDeg,
        duration: 1.15,
        ease: "power3.out",
        onUpdate: () => applyOrbPosition(angleState.current.deg),
        onComplete: () => {
          hasEnteredRef.current = true;
        },
        scrollTrigger: {
          trigger: ".sundial-frame",
          start: "top 80%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const targetDeg = SUN_DIAL_DATA[activeIndex].angleDeg;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduced) {
      angleState.current.deg = targetDeg;
      applyOrbPosition(targetDeg);
      return;
    }

    if (hasEnteredRef.current) {
      gsap.to(angleState.current, {
        deg: targetDeg,
        duration: 0.68,
        ease: "power3.out",
        overwrite: "auto",
        onUpdate: () => applyOrbPosition(angleState.current.deg),
      });
    }

    if (stageRef.current) {
      gsap.fromTo(
        stageRef.current,
        { opacity: 0.55, y: 6 },
        {
          opacity: 1,
          y: 0,
          duration: 0.38,
          ease: "power2.out",
          clearProps: "transform",
        }
      );
    }
  }, [activeIndex]);

  return (
    <section
      ref={sectionRef}
      id="sundial"
      className="w-full max-w-6xl mx-auto px-5 sm:px-6 lg:px-12 py-14 lg:py-24"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-7 border-b border-earthy-teak/15 mb-7 lg:mb-10">
        <div>
          <p className="sundial-head-item font-mono-label text-[11px] uppercase tracking-[0.14em] text-sunset-terracotta mb-2 flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px]">
              wb_twilight
            </span>
            <span>Rhythm of a Day</span>
          </p>
          <h2 className="sundial-head-item font-editorial text-[30px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
            The Saanj Sun-Dial
          </h2>
        </div>
        <p className="sundial-head-item text-[14px] text-earthy-teak max-w-sm leading-relaxed">
          Select an hour on the dial to see how the farm shifts from morning
          dew to starlit night.
        </p>
      </div>

      {/* Time-Adaptive Sun-Dial Shell */}
      <div
        className={`sundial-frame rounded-2xl border p-4 sm:p-7 lg:p-9 transition-colors duration-500 ${t.shellBg} ${t.shellBorder}`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-9 items-center">
          {/* Dial & 4-Stop Time Bar */}
          <div
            className={`lg:col-span-5 rounded-2xl border p-4 sm:p-6 flex flex-col items-center gap-4 shadow-[0_2px_12px_rgba(35,27,21,0.05)] transition-colors duration-500 ${t.dialBg} ${t.dialBorder}`}
          >
            <div className="w-full max-w-[360px]">
              <svg
                aria-label="Saanj Sun-Dial"
                className="w-full h-auto overflow-visible select-none"
                role="group"
                viewBox="0 0 380 182"
              >
                <defs>
                  <linearGradient
                    id="sundial-warm-trail"
                    x1="0%"
                    y1="50%"
                    x2="100%"
                    y2="50%"
                  >
                    <stop offset="0%" stopColor="#556B45" />
                    <stop offset="45%" stopColor="#D99B38" />
                    <stop offset="80%" stopColor="#C85A32" />
                    <stop offset="100%" stopColor="#E8BA6B" />
                  </linearGradient>
                </defs>

                {/* Horizon Line */}
                <line
                  x1="44"
                  y1={CY}
                  x2="336"
                  y2={CY}
                  stroke={t.horizonStroke}
                  strokeOpacity="0.25"
                  strokeWidth="1"
                />

                {/* Inner Dashed Meridian */}
                <path
                  d={INNER_ARC_PATH}
                  fill="none"
                  stroke={t.horizonStroke}
                  strokeOpacity="0.2"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                />

                {/* Outer Degree Ticks */}
                {DEGREE_TICKS.map((tick) => (
                  <line
                    key={tick.deg}
                    x1={tick.p1.x}
                    y1={tick.p1.y}
                    x2={tick.p2.x}
                    y2={tick.p2.y}
                    stroke={t.tickStroke}
                    strokeOpacity={tick.isMajor ? 0.42 : 0.18}
                    strokeWidth={tick.isMajor ? 1.35 : 1}
                    strokeLinecap="round"
                  />
                ))}

                {/* Base Solar Track */}
                <path
                  d={ORBIT_ARC_PATH}
                  fill="none"
                  stroke={t.trackStroke}
                  strokeWidth="4"
                  strokeLinecap="round"
                />

                {/* Active Solar Trail */}
                <path
                  ref={trailRef}
                  d={ORBIT_ARC_PATH}
                  fill="none"
                  stroke="url(#sundial-warm-trail)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={ARC_LENGTH}
                  strokeDashoffset={ARC_LENGTH}
                />

                {/* Interactive Hour Nodes (Radially Padded Labels — Zero Overlap) */}
                {SUN_DIAL_DATA.map((seg, idx) => {
                  const pt = polarPoint(seg.angleDeg);
                  const labelPt = polarPoint(seg.angleDeg, ORBIT_R + 28);
                  const isActive = idx === activeIndex;

                  return (
                    <g
                      key={seg.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${seg.time} ${seg.tag}`}
                      aria-pressed={isActive}
                      onClick={() => setActiveIndex(idx)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setActiveIndex(idx);
                        }
                      }}
                      className="cursor-pointer group focus:outline-none"
                    >
                      <circle cx={pt.x} cy={pt.y} r="20" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5 : 4}
                        fill={isActive ? seg.accentColor : "#F7F2EA"}
                        stroke={t.horizonStroke}
                        strokeOpacity={isActive ? 0.9 : 0.45}
                        strokeWidth="1.4"
                      />
                      <text
                        x={labelPt.x}
                        y={labelPt.y}
                        textAnchor={seg.labelAnchor}
                        dominantBaseline="middle"
                        className={`font-mono-label text-[9.5px] transition-colors ${
                          isActive
                            ? t.activeLabelClass
                            : `${t.inactiveLabelClass} group-hover:opacity-100`
                        }`}
                      >
                        {seg.arcLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Animated Sun / Moon Celestial Vector */}
                <g
                  ref={orbRef}
                  transform={`translate(${polarPoint(current.angleDeg).x}, ${
                    polarPoint(current.angleDeg).y
                  })`}
                  className="pointer-events-none"
                >
                  <CelestialVector
                    mode={current.celestial}
                    accentColor={current.accentColor}
                  />
                </g>

                {/* Center Readout */}
                <text
                  x={CX}
                  y={CY - 34}
                  textAnchor="middle"
                  className="font-mono-label text-[9.5px] uppercase tracking-[0.16em]"
                  fill={current.accentColor}
                  style={{ fontWeight: 600 }}
                >
                  {current.tag}
                </text>
                <text
                  x={CX}
                  y={CY - 10}
                  textAnchor="middle"
                  className={`font-editorial text-[27px] font-normal tracking-[-0.02em] transition-colors duration-300 ${t.dialTimeClass}`}
                >
                  {current.time}
                </text>
              </svg>
            </div>

            {/* Clean Single-Line 4-Time Tab Switcher */}
            <div
              className={`w-full grid grid-cols-4 gap-1 p-1 rounded-xl border transition-colors duration-500 ${t.tabBarBg}`}
            >
              {SUN_DIAL_DATA.map((seg, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`py-2 px-1 rounded-lg font-mono-label text-[11px] font-semibold tracking-tight text-center transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? `${t.tabActiveBg} ${t.tabActiveText} shadow-2xs`
                        : t.tabInactiveText
                    }`}
                  >
                    {seg.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time-Adapted Photo & Editorial Card */}
          <div
            ref={stageRef}
            className={`lg:col-span-7 rounded-2xl border overflow-hidden shadow-[0_4px_18px_rgba(35,27,21,0.06)] flex flex-col transition-colors duration-500 ${t.cardBg} ${t.cardBorder}`}
          >
            <div className="aspect-[16/9] w-full bg-sandstone-courtyard overflow-hidden">
              <img
                key={current.id}
                src={resolvePhoto(current.slotId)}
                alt={`${current.time} - ${current.title}`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-5 sm:p-6 lg:p-7 flex flex-col gap-2">
              <span
                className={`font-mono-label text-[10.5px] uppercase tracking-[0.12em] font-semibold transition-colors duration-500 ${t.eyebrowColor}`}
              >
                {current.time} · {current.tag}
              </span>
              <h3
                className={`font-editorial text-[24px] sm:text-[29px] leading-[1.18] font-normal transition-colors duration-500 ${t.titleColor}`}
              >
                {current.title}
              </h3>
              <p
                className={`text-[14px] sm:text-[15px] leading-[1.65] transition-colors duration-500 ${t.bodyColor}`}
              >
                {current.desc}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
