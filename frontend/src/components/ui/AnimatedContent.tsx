import React, { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface AnimatedContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  trigger?: "mount" | "scroll";
  distance?: number;
  duration?: number;
  delay?: number;
  stagger?: number;
  threshold?: number;
  initialOpacity?: number;
  scale?: number;
  blur?: number;
  once?: boolean;
}

/** React Bits AnimatedContent, tuned for restrained dashboard entrance motion. */
const AnimatedContent: React.FC<AnimatedContentProps> = ({
  children,
  trigger = "scroll",
  distance = 18,
  duration = 0.48,
  delay = 0,
  stagger = 0,
  threshold = 0.12,
  initialOpacity = 0,
  scale = 0.985,
  blur = 0,
  once = true,
  className = "",
  style,
  ...props
}) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    const context = gsap.context(() => {
      const targets: Element[] = stagger > 0 && element.children.length
        ? Array.from(element.children)
        : [element];
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      gsap.set(element, { visibility: "visible" });
      if (reducedMotion) return;

      const animation = gsap.fromTo(
        targets,
        {
          y: distance,
          opacity: initialOpacity,
          scale,
          ...(blur > 0 ? { filter: `blur(${blur}px)` } : {}),
        },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          filter: blur > 0 ? "blur(0px)" : undefined,
          duration,
          delay,
          ease: "power3.out",
          stagger: stagger > 0 ? { each: stagger, from: "start" } : 0,
          clearProps: "transform,opacity,filter",
          paused: true,
        },
      );

      if (trigger === "mount") {
        animation.play();
        return;
      }

      ScrollTrigger.create({
        trigger: element,
        start: `top ${(1 - threshold) * 100}%`,
        once,
        onEnter: () => animation.play(),
        onLeaveBack: once ? undefined : () => animation.reverse(),
      });
    }, element);

    return () => context.revert();
  }, [blur, delay, distance, duration, initialOpacity, once, scale, stagger, threshold, trigger]);

  return (
    <div ref={ref} className={className} style={{ visibility: "hidden", ...style }} {...props}>
      {children}
    </div>
  );
};

export default AnimatedContent;
