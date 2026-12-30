"use client";

import LogoLoop from "@/components/reactbits/LogoLoop/LogoLoop";
import { sponsors } from "@/data/site";

export default function Sponsors() {
  return (
    <section className="sponsors-section theme-cream" aria-label="Partners and sponsors">
      <div className="container-x">
        <div className="sponsors-head">
          <p>Sample partner wall (mock names)</p>
          <p>Visakhapatnam / 2K27</p>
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
          fadeOutColor="#f3eddf"
          pauseOnHover
          scaleOnHover
          draggable
          ariaLabel="Mock sponsors"
        />
      </div>
    </section>
  );
}
