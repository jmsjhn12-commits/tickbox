import { Footer } from "@/components/ui";
import { Hero, LandingNav, SideDots } from "@/components/landing/Hero";
import { Focus, Marquee, Pricing, Principles, Spec, Stack, Start, Tunnel } from "@/components/landing/Sections";
import { Live } from "@/components/landing/Live";
import Intro from "@/components/motion/Intro";
import LandingMotion from "@/components/motion/LandingMotion";

export default function Home() {
  return (
    <>
      <Intro />
      <LandingMotion />
      <LandingNav />
      <SideDots />
      <main>
        <Hero />
        <Marquee />
        <Principles />
        <Focus />
        <Stack />
        <Pricing />
        <Spec />
        <Tunnel />
        <Start />
        <Live />
      </main>
      <div className="mt-6"><Footer /></div>
    </>
  );
}
