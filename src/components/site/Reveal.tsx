"use client";

import type { ReactNode } from "react";
import AnimatedContent from "@/components/reactbits/AnimatedContent/AnimatedContent";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  distance?: number;
  direction?: "vertical" | "horizontal";
  duration?: number;
  once?: boolean;
}

export default function Reveal({
  children,
  className,
  delay = 0,
  distance = 46,
  direction = "vertical",
  duration = 0.9,
  once = true,
}: RevealProps) {
  return (
    <AnimatedContent
      className={className}
      distance={distance}
      direction={direction}
      duration={duration}
      delay={delay}
      ease="power3.out"
      initialOpacity={0}
      animateOpacity
      threshold={0.12}
      trigger="scroll"
      once={once}
    >
      {children}
    </AnimatedContent>
  );
}
