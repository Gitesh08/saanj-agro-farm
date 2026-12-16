"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const FAQS = [
  {
    q: "What are the package timings and rates?",
    a: "Full Day Picnic is 9:00 AM to 6:00 PM at ₹650 per person. The 24 Hours Stay is ₹2,199 per person (4 guests per AC room).",
  },
  {
    q: "Are Veg, Non-Veg, and Seafood meals included?",
    a: "Yes. Both packages include wood-stove Breakfast, Hi-Tea, and Veg/Non-Veg Lunch, and the 24 Hours Stay also includes Veg, Non-Veg, and Seafood dinner.",
  },
  {
    q: "Is Boisar Railway Station pickup and drop included?",
    a: "Yes, pickup and drop from Boisar Railway Station is included for 24 Hours Stay packages. Share your train arrival time on WhatsApp when booking.",
  },
  {
    q: "How are AC rooms allotted for overnight stays?",
    a: "Each AC room accommodates 4 guests with attached washrooms. Families and groups are allotted private rooms together.",
  },
  {
    q: "What activities are included at the resort?",
    a: "Swimming pool, rain dance, evening campfire (for stay guests), coconut valley lawns, and a 2-minute walk to Nandgaon Beach.",
  },
  {
    q: "Is parking and Wi-Fi available for guests driving from Mumbai?",
    a: "Yes, Saanj is a 2-hour drive from Mumbai with secured parking for cars and buses, plus Wi-Fi across the stay.",
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.from(".faq-row", {
        y: 16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.065,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".faq-list",
          start: "top 95%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="faq"
      className="w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Header */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-sunset-terracotta flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[15px]">
              help_outline
            </span>
            <span>Before You Travel</span>
          </p>
          <h2 className="font-editorial text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.015em] text-roasted-tamarind font-normal">
            Frequently Asked Questions
          </h2>
          <p className="text-[14px] text-earthy-teak leading-relaxed">
            Honest answers about our rustic agro-tourism stay, chulha kitchen,
            and getting to Palghar.
          </p>
        </div>

        {/* Right Accordion */}
        <div className="faq-list lg:col-span-8 divide-y divide-earthy-teak/15 border-y border-earthy-teak/15">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="faq-row py-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer py-1"
                >
                  <span className="font-editorial text-[21px] sm:text-[23px] text-roasted-tamarind leading-snug">
                    {item.q}
                  </span>
                  <span
                    className={`material-symbols-outlined text-[20px] text-sunset-terracotta shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    expand_more
                  </span>
                </button>
                {isOpen && (
                  <p className="mt-2.5 pr-8 text-[14px] leading-[1.7] text-earthy-teak">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
