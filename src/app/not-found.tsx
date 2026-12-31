import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="notfound">
      <div className="notfound-inner">
        <div className="code" aria-hidden="true">
          404
        </div>
        <h1>Page not found</h1>
        <p>
          This page is not part of CSE 2K27. The events, schedule and pass desk are
          one click away.
        </p>
        <div className="actions">
          <Link href="/" className="btn btn-coral">
            <ArrowLeft size={16} />
            Back to home
          </Link>
          <Link href="/events" className="btn btn-ghost">
            Browse events
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
