import { Footer } from "@/components/ui";
import { Hero, LandingNav, SideDots } from "@/components/landing/Hero";
import { Focus, Marquee, Pricing, Principles, Spec, Stack, Start } from "@/components/landing/Sections";
import { Live } from "@/components/landing/Live";
import { Compare, Faq, Numbers, UseCases } from "@/components/landing/More";
import { Flow } from "@/components/landing/Flow";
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
        <Numbers />
        <Flow />
        <Principles />
        <Focus />
        <UseCases />
        <Stack />
        <Pricing />
        <Compare />
        <Spec />
        <Start />
        <Live />
        <Faq />
      </main>
      <div className="mt-6"><Footer /></div>
    </>
  );
}
