import Image from "next/image";
import {
  Mail,
  Github,
  Linkedin,
  MessageCircle,
  Clock,
} from "lucide-react";

export function ProfileCard() {
  const expertise = [
    "Software Engineering",
    "Artificial Intelligence",
    "Cybersecurity",
    "Robotics",
    "Technical Education",
  ];

  return (
    <div className="surface rounded-lg p-6 md:p-8">
      {/* Profile Header */}
      <div className="flex flex-col items-center text-center">
        <div className="relative h-32 w-32 overflow-hidden rounded-full border border-cyan/30 shadow-[0_0_25px_rgba(34,211,238,0.15)]">
          <Image
            src="/profile.jpg"
            alt="Irorunoluwa Akinyemi"
            fill
            priority
            className="object-cover"
          />
        </div>

        <h2 className="mt-5 text-2xl font-bold text-white">
          Irorunoluwa Akinyemi
        </h2>

        <p className="mt-2 text-sm font-medium text-cyan">
          Computer Scientist • Software Engineer • AI Systems Builder • Educator
        </p>
      </div>

      {/* Bio */}
      <div className="mt-8 space-y-4 text-steel leading-7">
        <p>
          I build intelligent software systems and learning ecosystems across
          artificial intelligence, cybersecurity, robotics, and modern software
          engineering.
        </p>

        <p>
          My focus is transforming complex ideas into practical tools,
          educational frameworks, and scalable technology solutions that create
          real-world impact.
        </p>
      </div>

      {/* Expertise */}
      <div className="mt-8">
        <h3 className="font-semibold text-white">
          Areas of Expertise
        </h3>

        <div className="mt-4 flex flex-wrap gap-2">
          {expertise.map((item) => (
            <span
              key={item}
              className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 text-sm text-cyan"
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Contact Details */}
      <div className="mt-10 space-y-5">

        <div className="flex items-center gap-3">
          <Mail className="h-5 w-5 text-cyan" />

          <div>
            <h4 className="font-medium text-white">
              Email
            </h4>

            <a
              href="mailto:roarinsight.corp@gmail.com"
              className="text-sm text-steel hover:text-cyan"
            >
              roarinsight.corp@gmail.com
            </a>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Github className="h-5 w-5 text-cyan" />

          <div>
            <h4 className="font-medium text-white">
              GitHub
            </h4>

            <a
              href="https://github.com/roarnml"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-steel hover:text-cyan"
            >
              github.com/roarnml
            </a>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Linkedin className="h-5 w-5 text-cyan" />

          <div>
            <h4 className="font-medium text-white">
              LinkedIn
            </h4>

            <a
              href="https://www.linkedin.com/in/irorunoluwa-akinyemi-51551531b/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-steel hover:text-cyan"
            >
              linkedin.com/in/irorunoluwa-akinyemi
            </a>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <MessageCircle className="h-5 w-5 text-cyan" />

          <div>
            <h4 className="font-medium text-white">
              WhatsApp
            </h4>

            <a
              href="https://wa.me/2349075734956"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-steel hover:text-cyan"
            >
              +234 907 573 4956
            </a>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5 text-cyan" />

          <div>
            <h4 className="font-medium text-white">
              Response Time
            </h4>

            <p className="text-sm text-steel">
              Usually within 24 hours.
            </p>
          </div>
        </div>
      </div>

      {/* Philosophy */}
      <div className="mt-10 rounded-lg border border-steel/15 bg-panel/60 p-5">
        <h3 className="font-semibold text-white">
          Engineering Philosophy
        </h3>

        <p className="mt-3 text-sm leading-7 text-steel">
          I believe technology should empower people, education should produce
          builders, and systems should be designed for clarity, scalability,
          and meaningful impact.
        </p>
      </div>
    </div>
  );
}