
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";

const resend = new Resend(process.env.RESEND_API_KEY);

const contactSchema = z.object({
  name: z.string().min(2, "Name must contain at least 2 characters"),
  email: z.email("Invalid email address"),
  subject: z.string().min(3, "Subject is too short"),
  message: z.string().min(10, "Message is too short"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const result = contactSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { name, email, subject, message } = result.data;

    // Send email to yourself
    await resend.emails.send({
      from: "RoarInsight Portfolio <onboarding@resend.dev>",
      to: process.env.CONTACT_EMAIL!,
      replyTo: email,
      subject: `📩 ${subject}`,
      html: `
        <div style="font-family:sans-serif;max-width:700px;margin:auto;">
          <h1>New Portfolio Contact</h1>

          <hr>

          <p><strong>Name:</strong> ${name}</p>

          <p><strong>Email:</strong> ${email}</p>

          <p><strong>Subject:</strong> ${subject}</p>

          <h3>Message</h3>

          <div style="background:#f5f5f5;padding:20px;border-radius:8px;">
            ${message}
          </div>
        </div>
      `,
    });

    // Auto reply
    await resend.emails.send({
      from: "RoarInsight <onboarding@resend.dev>",
      to: email,
      subject: "Thank you for reaching out!",
      html: `
      <div style="font-family:sans-serif;max-width:700px;margin:auto;line-height:1.7;">
        <h1>Thank you for contacting RoarInsight 🚀</h1>

        <p>Hello ${name},</p>

        <p>
        Thank you for reaching out. Your message has been received successfully.
        I appreciate your interest and will review your message as soon as possible.
        </p>

        <p>
        Typical response time is within 24 hours.
        </p>

        <hr>

        <p>
        Regards,<br>
        <strong>Akinyemi Irorunoluwa Daniel</strong><br>
        Computer Scientist | AI Engineer | Educator | Builder
        </p>
      </div>
      `,
    });

    return NextResponse.json({
      success: true,
      message: "Message sent successfully",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to send message",
      },
      {
        status: 500,
      }
    );
  }
}
