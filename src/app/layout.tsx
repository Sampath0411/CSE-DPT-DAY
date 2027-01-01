import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  JetBrains_Mono,
  Manrope,
} from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/site/SiteChrome";
import ClickSpark from "@/components/reactbits/ClickSpark/ClickSpark";
import { getContent } from "@/lib/content";

export const dynamic = "force-dynamic";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

const body = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  return {
    title: {
      default: `${site.name} - ${site.tagline}`,
      template: `%s | ${site.name}`,
    },
    description: site.description,
    applicationName: site.name,
    keywords: [
      site.name,
      "Department Day",
      "Andhra University",
      "CS&SE",
      "Hackathon",
      "Visakhapatnam",
    ],
  };
}

export const viewport: Viewport = {
  themeColor: "#08090b",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = await getContent();
  const { site, controls } = content;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${mono.variable} ${body.variable}`}
    >
      <body>
        <ClickSpark
          sparkColor={["#ff5b35", "#ffb347", "#69d7ff", "#f3eddf"]}
          sparkSize={9}
          sparkRadius={18}
          sparkCount={10}
          duration={520}
          shape="line"
          layer="front"
        >
          <SiteChrome
            site={site}
            maintenance={controls.maintenanceMode}
            liveNotice={{
              enabled: controls.liveNoticeEnabled,
              text: controls.liveNoticeText,
              updatedAt: controls.liveNoticeUpdatedAt,
            }}
          >
            {children}
          </SiteChrome>
        </ClickSpark>
      </body>
    </html>
  );
}
