import type { Metadata } from "next";
import { CONTACT, telHref } from "@/lib/contact";

export const metadata: Metadata = { title: "Privacy Policy", description: "How MS AI School collects, uses and protects your data." };

const BUSINESS = "MS AI School";
const UPDATED = "3 December 2026";

/** Public privacy policy: the URL Meta asks for in WhatsApp Business verification. */
export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 pt-32 pb-24 leading-7 sm:px-6 [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:mt-1.5 [&_p]:my-3 [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_a]:underline">
      <h1 className="site-serif text-[44px] leading-none sm:text-[60px]">Privacy Policy</h1>
      <p className="text-sm">Last updated: {UPDATED}</p>
      <p>
        This policy explains how <strong>{BUSINESS}</strong> (msaischool.in) collects, uses and protects your personal
        data when you use our website and learning platform, or contact us through WhatsApp, Facebook, Instagram, phone
        or email.
      </p>

      <h2>1. Information we collect</h2>
      <ul>
        <li>Your name, phone number, WhatsApp number, email and city.</li>
        <li>Details you give in our enquiry forms, sign-up and Facebook / Instagram lead forms.</li>
        <li>WhatsApp messages (text, images, documents) you send to our WhatsApp Business number, and our replies.</li>
        <li>Your course enrollments, lesson progress, task submissions, orders and payment details you share with us.</li>
        <li>Basic technical data (browser, device, IP address) needed to keep the site working and secure.</li>
      </ul>

      <h2>2. How we use your information</h2>
      <ul>
        <li>To answer your enquiries and give you course, batch and fee information.</li>
        <li>To create your student account, enroll you in courses and track your progress.</li>
        <li>To record your payments and send receipts.</li>
        <li>To send WhatsApp messages you asked for: replies, class reminders, payment and course updates.</li>
        <li>To improve our courses and measure which of our ads work (Meta Conversions API), sharing only what is needed.</li>
      </ul>

      <h2>3. WhatsApp messaging</h2>
      <ul>
        <li>We use the WhatsApp Business Platform provided by Meta Platforms, Inc.</li>
        <li>We only message you after you contact us or give us your number and agree to be contacted.</li>
        <li>You can stop our messages at any time: reply <strong>STOP</strong> or tell our team, and we will stop.</li>
        <li>WhatsApp messages are also covered by the <a href="https://www.whatsapp.com/legal/privacy-policy" target="_blank" rel="noreferrer">WhatsApp Privacy Policy</a>.</li>
      </ul>

      <h2>4. Sharing</h2>
      <p>
        We do not sell or rent your personal data. Only our authorised staff and the service providers that run our
        systems (Meta / WhatsApp, cloud hosting, payment and email services) can access it, and only to provide our
        services. We may share data when the law requires it.
      </p>

      <h2>5. Security</h2>
      <p>Your data is stored on secured servers, sent over encrypted connections, and visible only to staff who need it.</p>

      <h2>6. How long we keep it</h2>
      <p>As long as you are an enquirer or student with us and for a reasonable time after, unless you ask us to delete it.</p>

      <h2>7. Your rights</h2>
      <p>
        You can ask to see, correct or delete your personal data, or stop marketing messages, at any time. Email{" "}
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> or WhatsApp us, and we will act within 30 days.
      </p>

      <h2>8. Cookies</h2>
      <p>We use only the cookies needed to keep you logged in and the site working.</p>

      <h2>9. Children</h2>
      <p>Our services are not meant for children under 13, and we do not knowingly collect their data.</p>

      <h2>10. Changes</h2>
      <p>We may update this policy. The date at the top shows the latest version.</p>

      <h2>11. Contact us</h2>
      <p>
        <strong>{BUSINESS}</strong>
        <br />
        {CONTACT.address}
        <br />
        Email: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        <br />
        Phone / WhatsApp: <a href={telHref(CONTACT.phone)}>{CONTACT.phone}</a>
      </p>
    </article>
  );
}
