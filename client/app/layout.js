
import "./globals.css";
import Providers from "./providers";

const SITE_URL = "https://store.rebirthmc.online";

export const metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: "RebirthMC Store | ร้านค้า Minecraft RebirthMC",
    template: "%s | RebirthMC Store",
  },

  description:
    "RebirthMC Store ร้านค้าอย่างเป็นทางการของ RebirthMC SMP เลือกซื้อไอเทม ยศพิเศษ และแพ็กเกจต่าง ๆ สำหรับเซิร์ฟเวอร์ Minecraft รองรับ Java และ Bedrock",

  applicationName: "RebirthMC Store",

  keywords: [
    "RebirthMC",
    "RebirthMC Store",
    "RebirthMC SMP",
    "RebirthMC Minecraft",
    "Minecraft Thailand",
    "Minecraft Server Thailand",
    "Minecraft Shop",
    "Minecraft Survival",
    "ร้านค้า Minecraft",
    "เติมเงิน Minecraft",
    "ซื้อยศ Minecraft",
    "เซิร์ฟเวอร์มายคราฟไทย",
  ],

  authors: [{ name: "RebirthMC Team" }],
  creator: "RebirthMC",
  publisher: "RebirthMC",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    locale: "th_TH",
    url: SITE_URL,
    siteName: "RebirthMC Store",
    title: "RebirthMC Store | ร้านค้า Minecraft RebirthMC",
    description:
      "ร้านค้าอย่างเป็นทางการของ RebirthMC SMP เลือกซื้อไอเทมและยศพิเศษได้ที่นี่",
    images: [
      {
        url: "/logo2.png",
        width: 1200,
        height: 630,
        alt: "RebirthMC Store",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "RebirthMC Store",
    description: "Minecraft Survival Multiplayer Server",
    images: ["/logo2.png"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "RebirthMC",
      url: SITE_URL,
      logo: `${SITE_URL}/logo2.png`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "RebirthMC Store",
      url: SITE_URL,
      description:
        "ร้านค้าอย่างเป็นทางการของ RebirthMC SMP Minecraft Server",
      inLanguage: "th-TH",
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />
      </head>

      <body className="min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
