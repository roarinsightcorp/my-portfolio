"use client";

import { useState } from "react";
import { SUBJECTS } from "@/lib/subjects";
import { submitContact } from "@/actions/contact";

export function ContactForm() {
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
        await submitContact(form);

        setForm({
        name: "",
        email: "",
        subject: "",
        message: "",
        });

        alert("Message sent successfully");
    } catch (err) {
        console.error(err);
        alert("Something went wrong");
    }

    setLoading(false);
    };

  return (
    <div className="space-y-8">

      {/* Message Card */}
      <div className="surface rounded-lg p-6 md:p-8">
        <h2 className="text-2xl font-bold text-white">
          Send a Message
        </h2>

        <p className="mt-3 text-steel">
          Tell me about your project, research, collaboration,
          consultation, or learning needs.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-8 space-y-5"
        >
          {/* Name */}
          <div>
            <label className="mb-2 block text-sm text-white">
              Name
            </label>

            <input
              type="text"
              value={form.name}
              onChange={(e) =>
                setForm({
                  ...form,
                  name: e.target.value,
                })
              }
              placeholder="Your name"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
            />
          </div>

          {/* Email */}
          <div>
            <label className="mb-2 block text-sm text-white">
              Email
            </label>

            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm({
                  ...form,
                  email: e.target.value,
                })
              }
              placeholder="your@email.com"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
            />
          </div>

          {/* Subject */}
          <div>
            <label className="mb-2 block text-sm text-white">
              Subject
            </label>

            <select
              value={form.subject}
              onChange={(e) =>
                setForm({
                  ...form,
                  subject: e.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
            >
              <option value="">
                Select a subject
              </option>

              {Object.values(SUBJECTS).map((subject) => (
                <option
                  key={subject.value}
                  value={subject.value}
                >
                  {subject.label}
                </option>
              ))}
            </select>
          </div>

          {/* Message */}
          <div>
            <label className="mb-2 block text-sm text-white">
              Message
            </label>

            <textarea
              rows={6}
              value={form.message}
              onChange={(e) =>
                setForm({
                  ...form,
                  message: e.target.value,
                })
              }
              placeholder="Tell me about your idea or project..."
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
            />
          </div>

          <button
            disabled={loading}
            className="w-full rounded-lg bg-cyan px-6 py-3 font-semibold text-black transition hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>

      {/* Meeting Card */}
      <div className="surface rounded-lg p-6 md:p-8">
        <h2 className="text-2xl font-bold text-white">
          Schedule a Meeting
        </h2>

        <p className="mt-3 text-steel">
          Book a session directly on my calendar.
        </p>

        <div className="mt-6 space-y-4 text-sm text-steel">

          <div className="rounded-lg border border-steel/20 bg-panel/50 p-4">
            <h3 className="font-semibold text-white">
              Availability
            </h3>

            <div className="mt-3 space-y-1">
              <p>🕘 9:00 AM – 2:00 PM</p>
              <p>🌙 7:00 PM – 2:00 AM</p>
            </div>
          </div>

          <div className="rounded-lg border border-steel/20 bg-panel/50 p-4">
            <h3 className="font-semibold text-white">
              Session Types
            </h3>

            <ul className="mt-3 space-y-2">
              <li>• 30 min Consultation</li>
              <li>• 60 min Project Discussion</li>
              <li>• 90 min Mentorship Session</li>
              <li>• 2 hr Workshop / Training</li>
            </ul>
          </div>

          <a
            href="https://calendly.com/roarinsight-corp"
            target="_blank"
            className="inline-flex w-full items-center justify-center rounded-lg bg-cyan px-6 py-3 font-semibold text-black transition hover:opacity-90"
          >
            Book a Meeting
          </a>
        </div>
      </div>

    </div>
  );
}