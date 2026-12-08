export const metadata = {
  title: "ร้านค้า Minecraft",
  description:
    "เลือกซื้อไอเทม แพ็กเกจ และสิทธิพิเศษต่าง ๆ ภายใน RebirthMC SMP",

  alternates: {
    canonical: "/shop",
  },

  openGraph: {
    title: "ร้านค้า Minecraft | RebirthMC",
    description: "เลือกซื้อไอเทมและแพ็กเกจสำหรับ RebirthMC SMP",
    url: "/shop",
    siteName: "RebirthMC",
    locale: "th_TH",
    type: "website",
  },
};

export default function ShopLayout({ children }) {
  return children;
}