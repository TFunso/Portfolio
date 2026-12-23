import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <article className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-3xl font-bold">Terms of use</h1>
      <p className="muted">Last updated December 2026.</p>

      <h2 className="text-xl font-bold">Using the site</h2>
      <p>Bible Quiz Master is for learning and fellowship. Please be kind in names you type in competitions and class quizzes; we may remove names that aren&apos;t.</p>

      <h2 className="text-xl font-bold">Purchases</h2>
      <p>Premium and Church are one-time payments that give access for one year from purchase. Nothing renews automatically. Premium is for an individual or household; Church is for a church, school or group, including use in classes and events.</p>
      <p>Ebook codes are for the buyer. A code works on a few devices, or on every device when linked to an account. Codes shared publicly may be turned off.</p>
      <p>{CONTACT_EMAIL ? <>If something isn&apos;t right with a purchase, contact <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</> : "If something isn't right with a purchase, contact us using the details on your receipt."}</p>

      <h2 className="text-xl font-bold" id="refunds">Refunds</h2>
      <p><strong>14-day money-back promise.</strong> If you&apos;re not happy with a purchase, ask for a refund within 14 days of buying and you&apos;ll get your money back in full, including any tax you paid. You don&apos;t need to give a reason.</p>
      <p>After 14 days, we&apos;ll still give you a full refund if something we sold you doesn&apos;t work as described and we can&apos;t fix it. We don&apos;t give partial refunds for unused time.</p>
      <p>To ask for a refund, {CONTACT_EMAIL ? <>email <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the address you bought with</> : "contact us using the details on your receipt"}, or contact Link support at <a className="underline" href="https://support.link.com">support.link.com</a>, who handle payments for us. Refunds go back to the card or account you paid with, usually within 5&ndash;10 business days.</p>
      <p>When a purchase is refunded, the Premium or Church access it gave ends, and any ebook code that came with it may be turned off. If your account had time left from an earlier purchase or code, you keep that time.</p>
      <p>Your card statement shows the payment as <em>LINK.COM*</em> followed by our name, because payments are processed by Stripe through Link. If you don&apos;t recognize a charge, please contact us before disputing it with your bank; we&apos;ll sort it out quickly.</p>

      <h2 className="text-xl font-bold">Content</h2>
      <p>Scripture quotations are from the King James Version. Questions are written to match the cited verses and are checked against the KJV text, but mistakes can happen: please report any you find. Interpretations of Scripture differ between traditions; questions stick to what the text says.</p>
      <p>The questions, quizzes, ebook and app are protected by copyright. Churches and families may print quizzes for their own groups; please don&apos;t resell or republish them.</p>
      <p>Certificates recognize personal achievement in the app. They are not academic or ministry qualifications.</p>

      <h2 className="text-xl font-bold">The service</h2>
      <p>We work to keep the site available and your progress safe, but the service is provided as it is, without guarantees. Progress kept only on a device can be lost if the browser&apos;s data is cleared; create an account or a backup to keep it.</p>
    </article>
  );
}
