import type { NotificationType } from './notification.model.js';

export interface EmailTemplateData {
  passengerName: string;
  bookingReference?: string;
  ticketReference?: string;
  transactionId?: string;
  trainName?: string;
  originStation?: string;
  destinationStation?: string;
  journeyDate?: string;
  seatNumbers?: string[];
  amount?: number | null;
  currency?: string;
  refundStatus?: string;
  verificationUrl?: string;
}

export interface RenderedEmailTemplate {
  subject: string;
  html: string;
  text: string;
}

function wrapHtml(title: string, bodyHtml: string, lang: 'en' | 'bn'): string {
  const footerNote =
    lang === 'bn'
      ? 'এটি RailBook BD থেকে স্বয়ংক্রিয়ভাবে পাঠানো বার্তা। অনুগ্রহ করে পাসওয়ার্ড বা গোপনীয় তথ্য কারো সাথে শেয়ার করবেন না।'
      : 'This is an automated message from RailBook BD. Never share passwords or confidential tokens.';
  return `<!DOCTYPE html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <div style="background:#064E32;padding:20px 24px;color:#ffffff;">
      <strong style="font-size:18px;">RailBook BD</strong>
      <div style="font-size:13px;color:#E9F6EF;margin-top:4px;">${title}</div>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.6;">
      ${bodyHtml}
    </div>
    <div style="padding:16px 24px;background:#f1f5f9;font-size:12px;color:#64748b;">
      ${footerNote}
    </div>
  </div>
</body>
</html>`;
}

export function renderNotificationEmail(
  type: NotificationType,
  lang: 'en' | 'bn',
  data: EmailTemplateData
): RenderedEmailTemplate {
  const name = data.passengerName || (lang === 'bn' ? 'যাত্রী' : 'Passenger');
  const ref = data.bookingReference ?? 'N/A';
  const tkt = data.ticketReference ?? 'N/A';
  const date = data.journeyDate ?? 'N/A';

  if (lang === 'bn') {
    switch (type) {
      case 'BOOKING_CREATED':
        return {
          subject: `RailBook BD — বুকিং হোল্ড তৈরি হয়েছে (${ref})`,
          html: wrapHtml(
            'আসন হোল্ড নিশ্চিতকরণ',
            `<p>প্রিয় ${name},</p><p>আপনার বুকিং রেফারেন্স <strong>${ref}</strong>-এর জন্য আসন সাময়িকভাবে হোল্ড করা হয়েছে (যাত্রার তারিখ: ${date})। অনুগ্রহ করে নির্ধারিত সময়ের মধ্যে পেমেন্ট সম্পন্ন করুন।</p>`,
            'bn'
          ),
          text: `প্রিয় ${name}, আপনার বুকিং (${ref}) এর জন্য আসন সাময়িকভাবে হোল্ড করা হয়েছে। যাত্রার তারিখ: ${date}।`,
        };
      case 'PAYMENT_VERIFIED':
        return {
          subject: `RailBook BD — পেমেন্ট যাচাই সম্পন্ন (${ref})`,
          html: wrapHtml(
            'পেমেন্ট যাচাইকৃত',
            `<p>প্রিয় ${name},</p><p>আপনার বুকিং <strong>${ref}</strong>-এর পেমেন্ট (${data.transactionId ?? ''}) সার্ভার-সাইডে যাচাই সম্পন্ন হয়েছে।</p>`,
            'bn'
          ),
          text: `প্রিয় ${name}, আপনার বুকিং ${ref}-এর পেমেন্ট যাচাই সম্পন্ন হয়েছে।`,
        };
      case 'TICKET_ISSUED':
        return {
          subject: `RailBook BD — ডিজিটাল টিকিট ইস্যু হয়েছে (${tkt})`,
          html: wrapHtml(
            'ডিজিটাল টিকিট প্রস্তুত',
            `<p>প্রিয় ${name},</p><p>আপনার ডিজিটাল টিকিট <strong>${tkt}</strong> (বুকিং: ${ref}, ট্রেন: ${data.trainName ?? 'N/A'}, তারিখ: ${date}) ইস্যু করা হয়েছে। আপনার ড্যাশবোর্ড থেকে PDF টিকিট ডাউনলোড করতে পারবেন।</p>`,
            'bn'
          ),
          text: `প্রিয় ${name}, আপনার ডিজিটাল টিকিট ${tkt} (বুকিং: ${ref}, তারিখ: ${date}) ইস্যু হয়েছে।`,
        };
      case 'BOOKING_CANCELLED':
        return {
          subject: `RailBook BD — বুকিং বাতিল হয়েছে (${ref})`,
          html: wrapHtml(
            'বুকিং বাতিল',
            `<p>প্রিয় ${name},</p><p>আপনার বুকিং <strong>${ref}</strong> বাতিল করা হয়েছে এবং হোল্ড করা আসনসমূহ মুক্ত করা হয়েছে।</p>`,
            'bn'
          ),
          text: `প্রিয় ${name}, আপনার বুকিং ${ref} বাতিল করা হয়েছে।`,
        };
      case 'REFUND_UPDATED':
        return {
          subject: `RailBook BD — রিফান্ড অবস্থা আপডেট (${ref})`,
          html: wrapHtml(
            'রিফান্ড সমন্বয় আপডেট',
            `<p>প্রিয় ${name},</p><p>আপনার বুকিং <strong>${ref}</strong>-এর রিফান্ড/সমন্বয় অবস্থা আপডেট হয়েছে: <strong>${data.refundStatus ?? 'UPDATED'}</strong>।</p>`,
            'bn'
          ),
          text: `প্রিয় ${name}, আপনার বুকিং ${ref}-এর রিফান্ড অবস্থা আপডেট হয়েছে: ${data.refundStatus ?? 'UPDATED'}।`,
        };
    }
  }

  switch (type) {
    case 'BOOKING_CREATED':
      return {
        subject: `RailBook BD — Seat Hold Created (${ref})`,
        html: wrapHtml(
          'Seat Hold Created',
          `<p>Dear ${name},</p><p>Your seats have been temporarily held under booking reference <strong>${ref}</strong> for journey date <strong>${date}</strong>. Please complete payment before the hold expires.</p>`,
          'en'
        ),
        text: `Dear ${name}, your seat hold (${ref}) for ${date} is active. Complete payment before expiry.`,
      };
    case 'PAYMENT_VERIFIED':
      return {
        subject: `RailBook BD — Payment Verified (${ref})`,
        html: wrapHtml(
          'Payment Verified',
          `<p>Dear ${name},</p><p>Your payment (${data.transactionId ?? 'N/A'}) for booking <strong>${ref}</strong> has been verified server-side.</p>`,
          'en'
        ),
        text: `Dear ${name}, your payment for booking ${ref} has been verified.`,
      };
    case 'TICKET_ISSUED':
      return {
        subject: `RailBook BD — Digital Ticket Issued (${tkt})`,
        html: wrapHtml(
          'Digital Ticket Issued',
          `<p>Dear ${name},</p><p>Your digital ticket <strong>${tkt}</strong> for booking <strong>${ref}</strong> (${data.trainName ?? 'Train'}, ${date}) has been issued. You can download the PDF ticket from your dashboard.</p>`,
          'en'
        ),
        text: `Dear ${name}, your digital ticket ${tkt} for booking ${ref} (${date}) has been issued.`,
      };
    case 'BOOKING_CANCELLED':
      return {
        subject: `RailBook BD — Booking Cancelled (${ref})`,
        html: wrapHtml(
          'Booking Cancelled',
          `<p>Dear ${name},</p><p>Your booking <strong>${ref}</strong> has been cancelled and held seats have been released.</p>`,
          'en'
        ),
        text: `Dear ${name}, your booking ${ref} has been cancelled.`,
      };
    case 'REFUND_UPDATED':
      return {
        subject: `RailBook BD — Refund Status Updated (${ref})`,
        html: wrapHtml(
          'Refund Status Updated',
          `<p>Dear ${name},</p><p>The refund/reconciliation status for booking <strong>${ref}</strong> has been updated to: <strong>${data.refundStatus ?? 'UPDATED'}</strong>.</p>`,
          'en'
        ),
        text: `Dear ${name}, refund status for booking ${ref} is now: ${data.refundStatus ?? 'UPDATED'}.`,
      };
  }
}
