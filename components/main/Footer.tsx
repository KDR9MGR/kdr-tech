import React from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  RxDiscordLogo,
  RxGithubLogo,
  RxInstagramLogo,
  RxTwitterLogo,
  RxLinkedinLogo,
} from "react-icons/rx";
import { FaYoutube, FaFacebook } from "react-icons/fa";

interface FooterLink {
  id: string;
  title: string;
  url: string;
  category: string;
  icon_name: string | null;
  visible: boolean;
  order_index: number;
}

async function getFooterLinks(): Promise<FooterLink[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("footer_links")
      .select("*")
      .eq("visible", true)
      .order("order_index", { ascending: true });
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

const getIcon = (iconName: string | null) => {
  switch (iconName?.toLowerCase()) {
    case "youtube": return <FaYoutube className="w-4 h-4" />;
    case "github": return <RxGithubLogo className="w-4 h-4" />;
    case "discord": return <RxDiscordLogo className="w-4 h-4" />;
    case "instagram": return <RxInstagramLogo className="w-4 h-4" />;
    case "twitter": return <RxTwitterLogo className="w-4 h-4" />;
    case "linkedin": return <RxLinkedinLogo className="w-4 h-4" />;
    case "facebook": return <FaFacebook className="w-4 h-4" />;
    default: return null;
  }
};

const serviceLinks = [
  "Flutter App Development",
  "React Native Development",
  "Next.js Website Development",
  "Dynamic + CMS Websites",
  "UI/UX Design",
  "Backend Development",
  "App Store Submission",
  "Post-Launch Support",
];

const companyLinks = [
  { label: "About Us", href: "#about" },
  { label: "Our Process", href: "#process" },
  { label: "Portfolio", href: "#work" },
  { label: "Team", href: "#team" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

const Footer = async () => {
  const allLinks = await getFooterLinks();
  const socialLinks = allLinks.filter((l) => l.category === "social");
  const pageLinks = allLinks.filter((l) => l.category === "page");

  return (
    <footer className="w-full bg-theme-deep">
      <div className="theme-rule" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">

          {/* Col 1 — Brand */}
          <div className="flex flex-col gap-4 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5">
              <Image
                src="/images/kdr-tech-logo.png"
                alt="KDR Tech"
                width={36}
                height={36}
                className="rounded-md"
              />
              <div className="flex flex-col leading-none">
                <span className="font-bold text-white text-base">KDR Tech</span>
                <span className="text-[10px] text-theme-haze tracking-wider uppercase">
                  Digital Agency
                </span>
              </div>
            </Link>
            <p className="text-sm text-theme-haze leading-relaxed max-w-xs">
              Building mobile apps and websites that launch, scale, and sell — for founders across the globe.
            </p>
            <div className="flex items-center gap-3">
              {/* Static Instagram link — always shown */}
              <a
                href="https://www.instagram.com/app_developer_kdr/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-theme-card border border-theme-line text-theme-haze hover:text-white hover:border-theme-accent/50 transition-all"
              >
                <RxInstagramLogo className="w-4 h-4" />
              </a>
              {socialLinks.filter(l => l.icon_name?.toLowerCase() !== 'instagram').map((link) => {
                const Icon = getIcon(link.icon_name);
                return (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.title}
                    className="w-9 h-9 flex items-center justify-center rounded-lg bg-theme-card border border-theme-line text-theme-haze hover:text-white hover:border-theme-accent/50 transition-all"
                  >
                    {Icon}
                  </a>
                );
              })}
            </div>
          </div>

          {/* Col 2 — Services */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-5">Services</h4>
            <ul className="space-y-3">
              {serviceLinks.map((s) => (
                <li key={s}>
                  <span className="text-sm text-theme-haze hover:text-white transition-colors cursor-default">
                    {s}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3 — Company */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-5">Company</h4>
            <ul className="space-y-3">
              {(pageLinks.length > 0 ? pageLinks.map(l => ({ label: l.title, href: l.url })) : companyLinks).map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-theme-haze hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4 — Contact */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-5">Contact</h4>
            <ul className="space-y-3 mb-6">
              <li>
                <a href="mailto:developer.kdrtech.in@gmail.com" className="text-sm text-theme-haze hover:text-white transition-colors flex items-center gap-2">
                  📧 developer.kdrtech.in@gmail.com
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/919136667294"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-theme-haze hover:text-white transition-colors flex items-center gap-2"
                >
                  💬 WhatsApp
                </a>
              </li>
              <li>
                <a
                  href="https://calendly.com/developer-kdrtech-in/30min"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-theme-haze hover:text-white transition-colors flex items-center gap-2"
                >
                  📅 Book a Call
                </a>
              </li>
            </ul>
            <div>
              <p className="text-xs text-theme-haze mb-2 font-medium">Working hours (IST)</p>
              <p className="text-xs text-theme-haze-dim">Mon – Fri · 9 AM – 7 PM</p>
              <p className="text-xs text-theme-haze-dim">Overlaps US EST mornings & UK afternoons</p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-theme-line pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-theme-haze-dim">
            © {new Date().getFullYear()} KDR Tech. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-theme-haze-dim">
            <Link href="/contact-us" className="hover:text-white transition-colors">Contact Us</Link>
            <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms-and-conditions" className="hover:text-white transition-colors">Terms &amp; Conditions</Link>
            <Link href="/refund-and-cancellation-policy" className="hover:text-white transition-colors">Refund Policy</Link>
            <Link href="/shipping-and-delivery-policy" className="hover:text-white transition-colors">Shipping Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
