"use client";

import ScrollVelocity from "@/components/reactbits/ScrollVelocity/ScrollVelocity";

const items = [
  "HACKATHONS",
  "BOOTCAMPS",
  "FILM MAKING",
  "PHOTOGRAPHY",
  "SPORTS",
  "E-SPORTS",
  "CULTURALS",
];

export default function Marquee() {
  return (
    <div className="velocity-band" aria-hidden="true">
      <ScrollVelocity
        texts={[
          <span key="line">
            {items.map((item) => (
              <span className="velocity-item" key={item}>
                {item}
              </span>
            ))}
          </span>,
        ]}
        velocity={48}
        numCopies={5}
        gap={20}
        fontSize="clamp(2.4rem, 5.4vw, 5rem)"
        fontWeight={800}
        color="var(--cream)"
        draggable
        pauseOnHover
        scrollerStyle={{ lineHeight: 1 }}
      />
    </div>
  );
}
