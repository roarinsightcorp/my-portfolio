import { Card } from "@/components/ui/Card";
import { contactTypes } from "@/lib/subjects";

export function ContactTypes() {
  return (
    <section className="mt-20">
      <div className="mb-10">
        <h2 className="text-3xl font-bold text-white">
          Collaboration Areas
        </h2>

        <p className="mt-3 max-w-3xl text-steel">
          Whether you're building software, exploring AI, conducting
          research, or looking for mentorship, these are the primary
          areas where I provide support and collaboration.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {contactTypes.map(
          ({ title, text, icon: Icon, useCases, value }) => (
            <Card
              key={value}
              className="group transition duration-300 hover:border-cyan/40 hover:bg-panel/80"
            >
              {/* Icon */}
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan/10 text-cyan transition group-hover:bg-cyan group-hover:text-black">
                <Icon className="h-6 w-6" />
              </div>

              {/* Title */}
              <h3 className="mt-5 text-xl font-bold text-white">
                {title}
              </h3>

              {/* Description */}
              <p className="mt-3 text-sm leading-7 text-steel">
                {text}
              </p>

              {/* Divider */}
              <div className="my-5 border-t border-steel/10" />

              {/* Use cases */}
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan">
                  Typical Requests
                </p>

                <div className="space-y-2">
                  {useCases.map((useCase) => (
                    <div
                      key={useCase}
                      className="flex items-start gap-2 text-sm text-mist"
                    >
                      <span className="mt-1 text-cyan">
                        •
                      </span>

                      <span>{useCase}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )
        )}
      </div>
    </section>
  );
}