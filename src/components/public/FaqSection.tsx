"use client";

import { useState } from "react";

const FAQS = [
  {
    q: "What are the Full Day Picnic and 24 Hours Stay timings?",
    a: "Full Day Picnic is from 9:00 AM to 6:00 PM at ₹650 per person (including Breakfast/Hi-Tea, Veg & Non-Veg Lunch, Swimming Pool, and Rain Dance). Our 24 Hours Stay package is ₹2,199 per person (4 persons in an AC room), including all wood-stove meals, Seafood & Veg/Non-Veg Dinner, Camp Fire, and Boisar Railway Station pickup & drop.",
  },
  {
    q: "Are Pure Veg, Jain, and Non-Veg meals prepared separately?",
    a: "Yes. Our farm kitchen prepares Pure Veg Maharashtrian thalis (jowar bhakri, pithla, seasonal bhaji, dal) and Gavran Chicken curries on separate earthen chulhas. Jain meals (without onion/garlic) and mild kids khichdi are available on prior request.",
  },
  {
    q: "How far is Saanj from Mumbai, Palghar Station, and Nandgaon Beach?",
    a: "Saanj (Laxmi Laxman Wadi, Palghar) is roughly a 2-hour drive from Mumbai via NH-48. It is 12 minutes from Palghar Railway Station, 2 minutes from Nandgaon-Tarapur Beach, and 18 minutes from Kelva Beach.",
  },
  {
    q: "What is the difference between AC and Non-AC cottages?",
    a: "All cottages feature comfortable bedding, crisp linen, attached washrooms, and private verandah sit-outs. AC cottages include split air-conditioning for warm afternoons, while Non-AC eco-tile cottages stay naturally breezy under the orchard canopy.",
  },
  {
    q: "How is mobile network coverage at the farm?",
    a: "Because Saanj is tucked inside Palghar's green agricultural belt, mobile data can occasionally be patchy depending on your carrier. We recommend downloading offline directions before leaving NH-48 or calling our host desk for landmark guidance.",
  },
  {
    q: "Do you provide Boisar Railway Station pickup and drop?",
    a: "Yes! Pickup and drop from Boisar Railway Station is included for all 24 Hours Stay packages. Simply share your train arrival time on WhatsApp when confirming your booking.",
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="gsap-reveal w-full max-w-6xl mx-auto px-6 lg:px-12 py-16 lg:py-24"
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
        <div className="lg:col-span-8 divide-y divide-earthy-teak/15 border-y border-earthy-teak/15">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="py-4">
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
