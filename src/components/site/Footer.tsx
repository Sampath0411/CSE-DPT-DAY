import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import BlurText from "@/components/reactbits/BlurText/BlurText";
import Magnet from "@/components/reactbits/Magnet/Magnet";
import ShinyText from "@/components/reactbits/ShinyText/ShinyText";
import type { SiteSettings } from "@/data/site";

export default function Footer({ site }: { site: SiteSettings }) {
  return (
    <footer className="footer">
      <div className="container-x">
        <div className="footer-cta">
          <div>
            <BlurText
              text="SEE YOU ON"
              className="footer-big"
              animateBy="letters"
              direction="bottom"
              effect="blur"
              delay={80}
            />
            <div className="footer-big" aria-label="12 to 13 February 2027">
              <span className="footer-date">12-13</span> FEB.
            </div>
          </div>
          <div className="footer-cta-side">
            <ShinyText
              text={`Registrations close ${site.deadline}`}
              color="rgba(243,237,223,0.55)"
              shineColor="#ffb199"
              speed={0.6}
              className="eyebrow"
            />
            <p>
              Entry is free. Pick your event, sign up before {site.deadline} and come
              ready to play, watch or cheer.
            </p>
            <Magnet padding={42} magnetStrength={1.5}>
              <Link href="/register" className="btn btn-coral btn-lg">
                Register for an event
                <ArrowUpRight size={18} strokeWidth={2.4} />
              </Link>
            </Magnet>
          </div>
        </div>

        <div className="footer-mid">
          <div className="footer-col brand-col">
            <Link href="/" className="brand">
              <span className="brand-mark" aria-hidden="true">
                27
              </span>
              <span className="brand-text">
                <strong>{site.name}</strong>
                <span>{site.tagline}</span>
              </span>
            </Link>
            <p>
              The annual Department Day of Computer Science &amp; Systems Engineering
              at {site.college}, {site.city}.
            </p>
          </div>

          <div className="footer-col">
            <h4>Explore</h4>
            <ul>
              <li><Link href="/events">Events</Link></li>
              <li><Link href="/#schedule">Schedule</Link></li>
              <li><Link href="/#wall">Wall of Fame</Link></li>
              <li><Link href="/#team">Core Team</Link></li>
              <li><Link href="/#faq">FAQ</Link></li>
              <li><Link href="/pass">Find your pass</Link></li>
              <li><Link href="/verify">Verify certificate</Link></li>
              <li><Link href="/admin">Admin</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Find us</h4>
            <address>
              {site.department},
              <br />
              {site.college},
              <br />
              {site.city} 530003
              <br />
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </address>
          </div>

          <div className="footer-col follow-col">
            <h4>Follow</h4>
            <ul>
              <li>Instagram {site.instagram}</li>
              <li>Use {site.hashtag}</li>
              <li>Help desk: CS&amp;SE Atrium</li>
            </ul>
            <div className="footer-social">
              <a className="icon-btn" href={`mailto:${site.email}`} aria-label="Email">
                <Mail size={16} />
              </a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {site.year} <b>{site.name}</b>. {site.department}, AUCE.</span>
          <span>
            Built with Next.js, React Bits and Supabase.{" "}
            <Link href="/organizer" className="footer-role-link">
              Organizer login
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
