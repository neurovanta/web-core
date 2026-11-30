"use client";

import Image from "next/image";
import { useState, useRef, useEffect } from "react";
import gsap from "gsap";
import { motion, AnimatePresence } from "framer-motion";
import { AnimatedHeading } from "@/app/components/client/animations/AnimateHeading";
import Reveal from "@/app/components/client/animations/RevealItemsOneByOneAnimation";
import { moveUpV2 } from "@/app/components/client/animations/motionVarinats";
import { SectionDescription } from "@/app/components/client/animations/SectionDescription";
import { ElasticEffect } from "../animations/ElasticEffect";

interface TabsImageProps {
  data: {
    title: string;
    subtitle: string;
    tabs: {
      title: string;
      image: string;
    }[];
  };
}

// Straight vertical edge moving left → right: keeps everything right of --edge (%),
// so GSAP only tweens one number.
const WIPE_CLIP = "inset(0 0 0 calc(var(--edge) * 1%))";

// Every tab image stays mounted (already decoded), stacked. On a new tab the current
// image is clipped away from left to right behind a straight edge, uncovering the new one
// underneath. A wipe still running stays on top of the one just started, so quick
// hovers stack instead of flashing or jumping.
const ImageWipe = ({
  className,
  tabs,
  activeIndex,
}: {
  className?: string;
  tabs: { title: string; image: string }[];
  activeIndex: number;
}) => {
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const shownRef = useRef(activeIndex);
  // Visibility is owned by GSAP after mount; the class only sets the starting state,
  // so a re-render never hides the image that is still being wiped away.
  const [initialIndex] = useState(activeIndex);

  useEffect(() => {
    const images = imagesRef.current;
    const outgoing = images[shownRef.current];
    const incoming = images[activeIndex];
    if (shownRef.current === activeIndex || !outgoing || !incoming) return;
    shownRef.current = activeIndex;

    gsap.killTweensOf(incoming);
    images.forEach((image) => {
      if (!image || image === outgoing || image === incoming) return;
      if (gsap.isTweening(image))
        gsap.set(image, { zIndex: Number(image.style.zIndex) + 1 });
      else gsap.set(image, { visibility: "hidden", zIndex: 0 });
    });
    gsap.set(incoming, { visibility: "visible", zIndex: 0 });
    incoming.style.clipPath = "";

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(outgoing, { visibility: "hidden" });
      return;
    }
    // set directly: GSAP would try to parse the var() inside the polygon
    gsap.set(outgoing, { zIndex: 1 });
    outgoing.style.clipPath = WIPE_CLIP;
    gsap.fromTo(
      outgoing,
      { "--edge": 0 },
      {
        "--edge": 100,
        duration: 1.2,
        ease: "power2.inOut",
        onComplete: () => {
          gsap.set(outgoing, { visibility: "hidden", zIndex: 0 });
          outgoing.style.clipPath = "";
        },
      },
    );
  }, [activeIndex]);

  return (
    <div className={className}>
      <ElasticEffect />
      <div className="absolute inset-0">
        {tabs.map((tab, i) => (
          <Image
            key={`${tab.title}-${i}`}
            ref={(el) => {
              imagesRef.current[i] = el;
            }}
            src={tab.image}
            alt={tab.title}
            fill
            className={`object-cover pointer-events-none ${i === initialIndex ? "" : "invisible"}`}
          />
        ))}
      </div>
    </div>
  );
};

export default function TabsImage({ data }: TabsImageProps) {
  const { title, subtitle, tabs } = data;
  const [activeIndex, setActiveIndex] = useState(0);

  const half = Math.ceil(tabs.length / 2);
  const leftCol = tabs.slice(0, half);
  const rightCol = tabs.slice(half);

  const triggerTransition = (idx: number) => {
    if (idx === activeIndex) return;
    setActiveIndex(idx);
  };

  return (
    <section className="bg-cream-bg overflow-hidden">
      <div className="container py-[60px] lg:py-120">
        <div className="flex flex-col lg:flex-row lg:items-center gap-60 3xl:gap-[112px]">
          {/* Left Side */}
          <div className="flex flex-col">
            <AnimatedHeading
              title={title}
              mode="reveal"
              className="text-secondary mb-[15px] sm:mb-20 max-w-[14ch]"
            />
            <SectionDescription
              text={subtitle}
              className="text-description text-secondary tracking-[-0.03em] mb-[30px] lg:mb-60"
            />

            {/* Mobile image */}
            <ImageWipe
              className="relative w-full aspect-4/3 lg:hidden overflow-hidden mb-[15px] max-[430px]:max-h-[224px] min-[431px]:max-h-[420px]"
              tabs={tabs}
              activeIndex={activeIndex}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-30 3xl:gap-x-[33px]">
              {[leftCol, rightCol].map((col, colIdx) => (
                <ul key={colIdx} className="flex flex-col">
                  {col.map((tab, itemIndex) => {
                    const globalIdx =
                      colIdx === 0 ? itemIndex : leftCol.length + itemIndex;
                    const isActive = globalIdx === activeIndex;

                    return (
                      <Reveal
                        key={tab.title}
                        variants={moveUpV2}
                        delayRange={itemIndex * 0.14}
                      >
                        <li>
                          <button
                            onClick={() => triggerTransition(globalIdx)}
                            onMouseEnter={() => triggerTransition(globalIdx)}
                            className="group w-full text-left bg-none border-none xl:min-w-[310px] 3xl:min-w-[350px]"
                          >
                            {colIdx === 0 && itemIndex === 0 && (
                              <div className="h-px w-full bg-border-color lg:hidden" />
                            )}
                            {colIdx === 1 && itemIndex === 0 && (
                              <div className="h-px w-full bg-border-color hidden md:block lg:hidden" />
                            )}
                            <div className="flex items-center gap-[6px] justify-between relative overflow-hidden max-h-[49px]">
                              <AnimatePresence>
                                {isActive && (
                                  <motion.span
                                    key={globalIdx}
                                    className="absolute inset-y-0 left-0 pointer-events-none"
                                    style={{
                                      background:
                                        "linear-gradient(90deg, rgba(224, 224, 224, 0) 0%, #E0E0E0 48.56%, rgba(224, 224, 224, 0) 100%)",
                                    }}
                                    initial={{ width: "0%" }}
                                    animate={{ width: "100%" }}
                                    exit={{ width: "0%" }}
                                    transition={{
                                      duration: 0.35,
                                      ease: "easeInOut",
                                    }}
                                  />
                                )}
                              </AnimatePresence>

                              <span
                                className={`relative z-10 text-19 leading-[2.3] h-[40px] flex items-center lg:h-auto xl:leading-[2.631578947368421] lg:tracking-[-0.03em] transition-colors duration-300 ${
                                  isActive
                                    ? "text-secondary font-semibold"
                                    : "text-secondary hover:text-secondary/80"
                                }`}
                              >
                                {/* An invisible bold copy reserves the bold width, so selecting a
                                    tab never widens the column and resizes the image beside it. */}
                                <span className="grid">
                                  <span
                                    aria-hidden
                                    className="col-start-1 row-start-1 invisible font-semibold"
                                  >
                                    {tab.title}
                                  </span>
                                  <span className="col-start-1 row-start-1">
                                    {tab.title}
                                  </span>
                                </span>
                              </span>
                            </div>

                            <div className="h-px w-full bg-border-color" />
                          </button>
                        </li>
                      </Reveal>
                    );
                  })}
                </ul>
              ))}
            </div>
          </div>

          {/* Right Side — desktop image */}
          <ImageWipe
            className="hidden lg:block relative w-full lg:flex-1 lg:min-w-0 aspect-4/3 lg:aspect-auto lg:h-[420px] xl:h-[480px] 3xl:h-[578px] overflow-hidden"
            tabs={tabs}
            activeIndex={activeIndex}
          />
        </div>
      </div>
    </section>
  );
}
