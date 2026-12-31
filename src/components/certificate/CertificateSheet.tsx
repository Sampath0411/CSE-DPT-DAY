import type { SiteContent } from "@/data/site";
import type { Registration } from "@/lib/registrations";
import { certificateBodyText } from "@/lib/certificate";

/** One printable certificate sheet. Sizes are tuned for A4 landscape. */
export default function CertificateSheet({
  content,
  registration,
}: {
  content: SiteContent;
  registration: Registration;
}) {
  const { site, certificate } = content;
  const event = content.events.find((item) => item.slug === registration.eventSlug);
  const body = certificateBodyText(content, registration);

  return (
    <article className="cert-sheet" aria-label={`Certificate for ${registration.fullName}`}>
      <div className="cert-inner">
        <div className="cert-top">
          <span>{site.name}</span>
          <span>
            {site.department}, {site.college}
          </span>
        </div>

        <h1>{certificate.title}</h1>
        <p className="cert-sub">{certificate.subtitle}</p>
        <div className="cert-name">{registration.fullName}</div>
        <p className="cert-body">{body}</p>

        <div className="cert-meta">
          <span>Event: {event?.name ?? registration.eventSlug}</span>
          <span>Date: {event?.date ?? site.dates}</span>
          <span>Reg. no: {registration.regNumber}</span>
          <span>Pass: {registration.passCode}</span>
        </div>

        <div className="cert-signs">
          <div className="cert-sign">
            <b>{certificate.signatory1Name}</b>
            <span>{certificate.signatory1Role}</span>
          </div>
          <div className="cert-seal" aria-hidden="true">
            27
          </div>
          <div className="cert-sign">
            <b>{certificate.signatory2Name}</b>
            <span>{certificate.signatory2Role}</span>
          </div>
        </div>

        <div className="cert-foot">{certificate.footerNote}</div>
      </div>
    </article>
  );
}
