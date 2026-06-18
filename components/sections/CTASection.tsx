import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function CTASection() {
  return (
    <section className="px-5 py-20 md:px-8">
      <div className="surface mx-auto max-w-5xl rounded-lg p-8 text-center md:p-12">
        <p className="font-display text-xs font-bold uppercase tracking-[0.22em] text-cyan">
          Collaboration
        </p>
        <h2 className="mt-4 text-3xl font-bold text-white md:text-4xl">
          Ready to turn technical ideas into useful systems?
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-steel">
          Use the contact page for projects, teaching, speaking, client work, or technical partnerships.
        </p>
        <div className="mt-7">
          <Button href="/contact" icon={Send}>
            Start a Conversation
          </Button>
        </div>
      </div>
    </section>
  );
}
