"use server";

import { supabase } from "@/lib/supabase";
import { resend } from "@/lib/resend";

export async function submitContact(formData: {
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const { name, email, subject, message } = formData;

  // 1. Save to DB (CRM layer)
  await supabase.from("contact_messages").insert([
    {
      name,
      email,
      subject,
      message,
    },
  ]);

  // 2. Send email notification to you
  await resend.emails.send({
    from: "RoarInsight <onboarding@resend.dev>",
    to: "roarinsight.corp@gmail.com",
    subject: `New Contact: ${subject}`,
    html: `
      <h2>New Message</h2>
      <p><b>Name:</b> ${name}</p>
      <p><b>Email:</b> ${email}</p>
      <p><b>Subject:</b> ${subject}</p>
      <p>${message}</p>
    `,
  });

  return { success: true };
}