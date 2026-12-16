"use client";
import React from "react";
import { motion } from "framer-motion";
import { CheckCircle, ChevronRight, ArrowRight } from "lucide-react";
import Image from "next/image";
import { HeroBackdrop, HeroOrb } from "@/components/theme/HeroArt";

const CALENDLY_URL = "https://calendly.com/developer-kdrtech-in/30min";

const trustSignals = [
  "7+ Years Experience",
  "100+ Projects Delivered",
  "Clients in USA, UK, AU, CA",
  "30-Day Free Support",
  "Milestone Payments",
];

const HeroSection = () => {
  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center pt-16 pb-40 sm:pb-48 lg:pb-52 overflow-hidden"
    >
      {/* Background scene for the active world (Doomsday eclipse / Dune desert) */}
      <HeroBackdrop />
      {/* GTA-only glow blobs; the Doomsday and Dune stage lights itself */}
      <div className="vice-only absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[600px] bg-theme-accent/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 right-0 w-[500px] h-[400px] bg-theme-cool/8 rounded-full blur-[110px]" />
      </div>

      {/* z-10 keeps the copy above the absolutely-positioned backdrop (palms) */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">

          {/* Left — Copy */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="flex flex-col gap-6 text-center lg:text-left"
          >
            {/* Availability badge */}
            <div className="flex justify-center lg:justify-start">
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-theme-cool/10 border border-theme-cool/25 rounded-full text-sm font-medium text-theme-cool">
                <span className="w-2 h-2 bg-theme-cool rounded-full animate-pulse" />
                Accepting New Projects — 2 Spots Open This Month
              </span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] tracking-tight">
              Mobile Apps & Websites That{" "}
              <span className="text-gradient-blue">Launch Fast,</span>{" "}
              Look Premium, and{" "}
              <span className="text-gradient-green">Grow.</span>
            </h1>

            {/* Subheadline */}
            <p className="text-lg sm:text-xl text-theme-haze leading-relaxed max-w-xl mx-auto lg:mx-0">
              Flutter, React Native, and Next.js development for founders,
              startups, and businesses. Fixed-price packages. Weekly updates.
              English-speaking team. Projects from{" "}
              <span className="text-white font-semibold">$400 to $10,000.</span>
            </p>

            {/* Service pills */}
            <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
              {["📱 Mobile Apps", "🌐 Websites", "⚡ CMS Platforms", "🛒 E-commerce"].map((s) => (
                <span key={s} className="px-3 py-1.5 bg-theme-card border border-theme-line rounded-full text-xs text-theme-haze font-medium">
                  {s}
                </span>
              ))}
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <a
                href={CALENDLY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 bg-theme-btn hover:brightness-110 text-theme-on-accent font-semibold rounded-xl transition-all duration-200 shadow-lg shadow-theme-accent/30 hover:shadow-theme-accent/50 hover:-translate-y-0.5 text-base"
              >
                Book a Free Strategy Call
                <ArrowRight className="w-5 h-5" />
              </a>
              <a
                href="#services"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 bg-transparent border border-theme-line hover:border-theme-accent/50 hover:bg-theme-accent/5 text-white font-semibold rounded-xl transition-all duration-200 text-base"
              >
                See Packages & Pricing
                <ChevronRight className="w-5 h-5" />
              </a>
            </div>

            {/* Trust signals */}
            <div className="flex flex-wrap gap-x-5 gap-y-2 justify-center lg:justify-start pt-2">
              {trustSignals.map((signal) => (
                <span
                  key={signal}
                  className="inline-flex items-center gap-1.5 text-sm text-theme-haze"
                >
                  <CheckCircle className="w-4 h-4 text-theme-cool flex-shrink-0" />
                  {signal}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Right — Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15, ease: "easeOut" }}
            className="relative flex items-center justify-center lg:justify-end"
          >
            <div className="relative">
              {/* GTA-only sunset bloom behind the sun */}
              <div className="vice-only absolute inset-0 bg-gradient-to-b from-theme-warm/30 to-theme-accent/30 rounded-full blur-3xl scale-110" />

              <div className="relative w-72 h-72 lg:w-96 lg:h-96 flex items-center justify-center">
                {/* the dial around the logo (GTA keeps its striped sun) */}
                <HeroOrb />
                {/* logo medallion: the black sun in Doomsday */}
                <div id="hero-medallion" className="hero-medallion relative z-10 flex items-center justify-center w-40 h-40 lg:w-52 lg:h-52 rounded-full bg-theme-night/90 border border-theme-accent/60 neon-accent backdrop-blur-sm">
                  <Image
                    src="/images/kdr-tech-logo.png"
                    alt="KDR Tech — Mobile App & Website Development Agency"
                    width={220}
                    height={220}
                    className="w-36 h-36 lg:w-48 lg:h-48 object-contain"
                    priority
                  />
                </div>
              </div>

              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -top-4 -left-4 lg:-left-12 bg-theme-card border border-theme-line rounded-xl px-4 py-3 shadow-xl"
              >
                <div className="text-2xl font-bold text-white">100+</div>
                <div className="text-xs text-theme-haze">Projects Delivered</div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                className="absolute -bottom-4 -right-4 lg:-right-8 bg-theme-card border border-theme-line rounded-xl px-4 py-3 shadow-xl"
              >
                <div className="text-2xl font-bold text-theme-cool">94%</div>
                <div className="text-xs text-theme-haze">Client Retention</div>
              </motion.div>

              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute top-1/2 -right-6 lg:-right-14 -translate-y-1/2 bg-theme-card border border-theme-line rounded-xl px-4 py-3 shadow-xl"
              >
                <div className="text-2xl font-bold text-theme-accent">15+</div>
                <div className="text-xs text-theme-haze">Countries</div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
