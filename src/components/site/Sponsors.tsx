"use client";

import LogoLoop from "@/components/reactbits/LogoLoop/LogoLoop";

export default function Sponsors({ sponsors, city }: { sponsors: string[]; city: string }) {
  if (sponsors.length === 0) return null;

  return (
    <section className="sponsors-section theme-dark" aria-label="Partners and sponsors">
      <div className="container-x">
        <div className="sponsors-head">
          <p>Partners and sponsors</p>
          <p>{city} / 2K27</p>
        </div>
        <LogoLoop
          logos={sponsors.map((name) => ({
            node: (
              <span className="sponsor-logo">
                <i />
                {name}
              </span>
            ),
            ariaLabel: name,
          }))}
          speed={55}
          direction="left"
          gap={54}
          logoHeight={34}
          width="100%"
          fadeOut
          fadeOutWidth={0.12}
          fadeOutColor="#08090b"
          pauseOnHover
          scaleOnHover
          draggable
          ariaLabel="Sponsors"
        />
      </div>
    </section>
  );
}
