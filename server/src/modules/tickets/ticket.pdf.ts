import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { TicketStatus } from './ticket.model.js';

export interface TicketPdfData {
  ticketReference: string;
  bookingReference: string;
  ticketStatus: TicketStatus;
  passengerNames: string[];
  passengerCount: number;
  trainName: string;
  trainNumber: string;
  originStation: string;
  destinationStation: string;
  journeyDate: string;
  departureTime: string | null;
  coachName: string;
  seatNumbers: string[];
  totalAmount: number | null;
  currency: string;
  paymentStatus: string;
  issuedAt: Date;
  verificationUrl: string;
}

const formatIssuedAt = (date: Date): string =>
  date.toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Dhaka',
  });

export const generateTicketPdfBuffer = async (
  data: TicketPdfData
): Promise<Buffer> => {
  const qrBuffer = await QRCode.toBuffer(data.verificationUrl, {
    type: 'png',
    width: 150,
    margin: 1,
    errorCorrectionLevel: 'M',
  });

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 42,
      info: {
        Title: `RailBook BD Ticket - ${data.ticketReference}`,
        Author: 'RailBook BD',
        Subject: 'Digital Railway Ticket',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err) => reject(err));

    const pageWidth = doc.page.width - 84;
    const primaryGreen = '#065F46';
    const lightGreen = '#ECFDF5';
    const slate900 = '#0F172A';
    const slate600 = '#475569';
    const borderGray = '#CBD5E1';

    // Header Banner
    doc
      .rect(42, 42, pageWidth, 72)
      .fill(primaryGreen);

    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(20)
      .text('RailBook BD', 60, 56);

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#D1FAE5')
      .text('Digital Railway Ticket & Boarding Summary', 60, 82);

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#FFFFFF')
      .text(`STATUS: ${data.ticketStatus}`, 42, 68, {
        width: pageWidth - 18,
        align: 'right',
      });

    // Reference Summary Bar
    let cursorY = 128;
    doc
      .rect(42, cursorY, pageWidth, 52)
      .fillAndStroke(lightGreen, '#A7F3D0');

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(9)
      .text('TICKET REFERENCE', 58, cursorY + 10)
      .text('BOOKING REFERENCE', 245, cursorY + 10)
      .text('ISSUED AT (BDT)', 415, cursorY + 10);

    doc
      .fillColor(slate900)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(data.ticketReference, 58, cursorY + 25)
      .text(data.bookingReference, 245, cursorY + 25)
      .text(formatIssuedAt(data.issuedAt), 415, cursorY + 25);

    // Journey Details Section
    cursorY = 198;
    doc
      .fillColor(primaryGreen)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('Journey Details', 42, cursorY);

    cursorY += 18;
    doc
      .rect(42, cursorY, pageWidth, 130)
      .strokeColor(borderGray)
      .lineWidth(1)
      .stroke();

    const col1X = 58;
    const col2X = 310;

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(9)
      .text('TRAIN', col1X, cursorY + 14)
      .text('JOURNEY DATE', col2X, cursorY + 14);

    doc
      .fillColor(slate900)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`${data.trainName} (${data.trainNumber})`, col1X, cursorY + 28)
      .text(data.journeyDate, col2X, cursorY + 28);

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(9)
      .text('ROUTE', col1X, cursorY + 54)
      .text('DEPARTURE TIME', col2X, cursorY + 54);

    doc
      .fillColor(slate900)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(`${data.originStation} -> ${data.destinationStation}`, col1X, cursorY + 68)
      .text(data.departureTime ?? 'Unavailable', col2X, cursorY + 68);

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(9)
      .text('COACH & SEATS', col1X, cursorY + 94)
      .text('PASSENGERS', col2X, cursorY + 94);

    doc
      .fillColor(slate900)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(
        `${data.coachName} — ${data.seatNumbers.join(', ') || 'Unavailable'}`,
        col1X,
        cursorY + 108
      )
      .text(String(data.passengerCount), col2X, cursorY + 108);

    // Passenger & Fare Section + QR Code
    cursorY += 150;
    doc
      .fillColor(primaryGreen)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('Passengers & Payment', 42, cursorY);

    cursorY += 18;
    const leftBoxWidth = pageWidth - 175;
    doc
      .rect(42, cursorY, leftBoxWidth, 160)
      .strokeColor(borderGray)
      .stroke();

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(9)
      .text('PASSENGER NAMES', 58, cursorY + 14);

    const passengerText =
      data.passengerNames.length > 0
        ? data.passengerNames.map((n, idx) => `${idx + 1}. ${n}`).join('\n')
        : 'Unavailable';

    doc
      .fillColor(slate900)
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text(passengerText, 58, cursorY + 30, {
        width: leftBoxWidth - 32,
      });

    const fareText =
      typeof data.totalAmount === 'number' && data.totalAmount > 0
        ? `${data.currency} ${data.totalAmount.toLocaleString('en-BD')}`
        : 'Fare information unavailable';

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(9)
      .text('TOTAL FARE', 58, cursorY + 114)
      .text('PAYMENT STATUS', 210, cursorY + 114);

    doc
      .fillColor(slate900)
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(fareText, 58, cursorY + 128)
      .text(data.paymentStatus, 210, cursorY + 128);

    // QR Code Box
    const qrBoxX = 42 + leftBoxWidth + 15;
    doc
      .rect(qrBoxX, cursorY, 160, 160)
      .strokeColor(borderGray)
      .stroke();

    doc.image(qrBuffer, qrBoxX + 18, cursorY + 12, {
      width: 124,
      height: 124,
    });

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(8)
      .text('Scan to verify ticket', qrBoxX + 10, cursorY + 142, {
        width: 140,
        align: 'center',
      });

    // Footer & Disclaimer
    cursorY += 185;
    doc
      .moveTo(42, cursorY)
      .lineTo(42 + pageWidth, cursorY)
      .strokeColor(borderGray)
      .stroke();

    doc
      .fillColor(slate600)
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        'Verification Disclaimer: RailBook BD booking verification. This is not an official Bangladesh Railway verification unless an authorized railway integration is established.',
        42,
        cursorY + 12,
        { width: pageWidth }
      );

    doc
      .fontSize(8)
      .text(`Verify online: ${data.verificationUrl}`, 42, cursorY + 42, {
        width: pageWidth,
      });

    doc.end();
  });
};
