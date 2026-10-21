import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

let transporter = null;

export const getMailTransporter = () => {
  if (transporter) return transporter;

  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.EMAIL_PORT, 10) || 587;
  const secure = process.env.EMAIL_SECURE === 'true';
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (!user || !pass) {
    console.warn('[EmailService] EMAIL_USER or EMAIL_PASS not configured. Emails will be logged to console.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass }
  });

  return transporter;
};

/**
 * Send an email notification with HTML template
 */
export const sendSystemEmail = async ({ to, subject, html, text }) => {
  if (!to) {
    console.warn('[EmailService] No recipient email specified.');
    return { success: false, reason: 'No recipient' };
  }

  const mailer = getMailTransporter();
  const from = process.env.EMAIL_FROM || process.env.EMAIL_USER || 'no-reply@sentrina.ph';

  if (!mailer) {
    console.log(`[EmailService LOG] To: ${to} | Subject: ${subject}`);
    return { success: true, simulated: true };
  }

  try {
    const info = await mailer.sendMail({
      from,
      to,
      subject,
      text: text || '',
      html
    });
    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error('[EmailService ERROR]', err.message);
    return { success: false, error: err.message };
  }
};

/**
 * Violation Citation Notice Email Template
 */
export const sendViolationCitationEmail = async ({
  to,
  residentName,
  referenceNumber,
  violationType,
  category,
  offenseCount,
  penalty,
  dueDate,
  appealDeadline,
  description
}) => {
  const formattedPenalty = Number(penalty || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 });
  const appealDateStr = appealDeadline
    ? new Date(appealDeadline).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'Within 3 days of this notice';
  const dueDateStr = dueDate ? new Date(dueDate).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '7 days from issuance';

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; background-color: #f8fafc; border-radius: 8px; overflow: hidden; border: 1px solid #e2e8f0;">
      <div style="background-color: #0B2239; padding: 24px; text-align: center; color: white;">
        <h1 style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;">SENTRINA SUBDIVISION ERP</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #cbd5e1;">HOA Violation & Compliance Management</p>
      </div>
      <div style="padding: 28px 24px; background-color: #ffffff;">
        <div style="display: inline-block; padding: 4px 10px; background-color: ${category === 'Major' ? '#fee2e2' : '#fef3c7'}; color: ${category === 'Major' ? '#991b1b' : '#92400e'}; border-radius: 12px; font-size: 12px; font-weight: 600; text-transform: uppercase;">
          Official Citation Notice
        </div>
        <h2 style="color: #0f172a; font-size: 18px; margin: 12px 0 8px;">Notice of Violation: ${referenceNumber}</h2>
        <p style="color: #334155; font-size: 14px; line-height: 1.5; margin: 0 0 16px;">
          Dear <strong>${residentName || 'Homeowner'}</strong>,
        </p>
        <p style="color: #334155; font-size: 14px; line-height: 1.5; margin: 0 0 16px;">
          This is an official communication from the Sentrina Subdivision HOA Administration. An infraction has been verified under your registered property unit.
        </p>

        <div style="background-color: #f8fafc; border-left: 4px solid #0B2239; padding: 16px; border-radius: 4px; margin-bottom: 20px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #334155;">
            <tr>
              <td style="padding: 4px 0; font-weight: 600; width: 40%;">Violation Type:</td>
              <td style="padding: 4px 0;">${violationType} (${category} Offense)</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: 600;">Offense Level:</td>
              <td style="padding: 4px 0;">${offenseCount === 1 ? '1st Offense' : offenseCount === 2 ? '2nd Offense' : `${offenseCount}rd+ Habitual Offense`}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: 600;">Assessed Fine / Penalty:</td>
              <td style="padding: 4px 0; font-size: 15px; font-weight: 700; color: ${Number(penalty) > 0 ? '#b91c1c' : '#15803d'};">
                ₱${formattedPenalty} ${Number(penalty) === 0 ? '(Formal Warning Only)' : ''}
              </td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: 600;">Settlement Due Date:</td>
              <td style="padding: 4px 0;">${dueDateStr}</td>
            </tr>
            <tr>
              <td style="padding: 4px 0; font-weight: 600;">3-Day Appeal Window:</td>
              <td style="padding: 4px 0; color: #b45309; font-weight: 600;">Closes on ${appealDateStr}</td>
            </tr>
            ${description ? `
            <tr>
              <td style="padding: 4px 0; font-weight: 600; vertical-align: top;">Details / Remarks:</td>
              <td style="padding: 4px 0;">${description}</td>
            </tr>` : ''}
          </table>
        </div>

        <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 14px; margin-bottom: 20px;">
          <h4 style="margin: 0 0 6px; color: #1e40af; font-size: 13px;">Right to Appeal</h4>
          <p style="margin: 0; font-size: 12px; color: #1e3a8a; line-height: 1.4;">
            You have a <strong>3-Day Appeal Window</strong> to challenge this citation or request administrative review. Please log in to your Sentrina Homeowner Portal and click <em>"File an Appeal"</em> on this citation card before <strong>${appealDateStr}</strong>.
          </p>
        </div>

        <p style="color: #64748b; font-size: 12px; line-height: 1.4; margin: 0;">
          Settlements can be transacted Over-The-Counter (OTC) at the HOA Administration Office during office hours. Unpaid tickets beyond the due date may lead to amenity suspension and administrative summons.
        </p>
      </div>
      <div style="background-color: #f1f5f9; padding: 14px 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
        © Sentrina Subdivision HOA Compliance & Operations Management System. All rights reserved.
      </div>
    </div>
  `;

  return sendSystemEmail({
    to,
    subject: `[Sentrina HOA] Violation Citation Notice - Ref: ${referenceNumber}`,
    html
  });
};

/**
 * Formal Summon Notice Email Template
 */
export const sendSummonNoticeEmail = async ({
  to,
  residentName,
  summonReference,
  hearingDate,
  location,
  reason,
  isFinal = false
}) => {
  const hearingDateStr = new Date(hearingDate).toLocaleString('en-PH', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 620px; margin: 0 auto; background-color: #f8fafc; border-radius: 8px; overflow: hidden; border: 2px solid ${isFinal ? '#b91c1c' : '#0B2239'};">
      <div style="background-color: ${isFinal ? '#7f1d1d' : '#0B2239'}; padding: 24px; text-align: center; color: white;">
        <h1 style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.5px;">${isFinal ? 'FINAL SUMMON & HEARING ORDER' : 'ADMINISTRATIVE SUMMON NOTICE'}</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #fecaca;">HOA Grievance & Compliance Committee</p>
      </div>
      <div style="padding: 28px 24px; background-color: #ffffff;">
        <h2 style="color: #0f172a; font-size: 17px; margin: 0 0 12px;">Summon Reference: ${summonReference}</h2>
        <p style="color: #334155; font-size: 14px; line-height: 1.5; margin: 0 0 16px;">
          Dear <strong>${residentName || 'Homeowner'}</strong>,
        </p>
        <p style="color: #334155; font-size: 14px; line-height: 1.5; margin: 0 0 16px;">
          ${isFinal 
            ? 'This is an urgent and FINAL summons issued due to delinquent unresolved violation fines exceeding 30 days.' 
            : 'You are hereby formally summoned to appear before the Sentrina HOA Grievance & Compliance Committee.'}
        </p>

        <div style="background-color: #fff1f2; border: 1px solid #fecdd3; padding: 18px; border-radius: 6px; margin-bottom: 20px;">
          <table style="width: 100%; border-collapse: collapse; font-size: 13px; color: #1e293b;">
            <tr>
              <td style="padding: 5px 0; font-weight: 700; width: 35%; color: #9f1239;">Hearing Schedule:</td>
              <td style="padding: 5px 0; font-weight: 700; color: #881337;">${hearingDateStr}</td>
            </tr>
            <tr>
              <td style="padding: 5px 0; font-weight: 700; color: #9f1239;">Venue / Location:</td>
              <td style="padding: 5px 0;">${location || 'HOA Administrative Office / Clubhouse Conference Hall'}</td>
            </tr>
            <tr>
              <td style="padding: 5px 0; font-weight: 700; color: #9f1239;">Grounds for Summon:</td>
              <td style="padding: 5px 0;">${reason || 'Habitual Infractions / Administrative Compliance Inquiry'}</td>
            </tr>
          </table>
        </div>

        <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 12px; margin-bottom: 20px;">
          <p style="margin: 0; font-size: 12px; color: #991b1b; line-height: 1.4;">
            <strong>Notice of Sanctions:</strong> Failure to attend this scheduled hearing may result in immediate suspension of subdivision privileges, facility booking locks, and endorsement to legal counsel for escalated collection under RA 9904.
          </p>
        </div>

        <p style="color: #64748b; font-size: 12px; margin: 0;">
          If you have already settled this obligation or submitted an approved promissory resolution, please present your official receipt to the HOA Secretary.
        </p>
      </div>
      <div style="background-color: #f1f5f9; padding: 14px 24px; text-align: center; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b;">
        Sentrina Subdivision Board of Directors & Grievance Committee
      </div>
    </div>
  `;

  return sendSystemEmail({
    to,
    subject: `[URGENT] ${isFinal ? 'FINAL SUMMON NOTICE' : 'HOA Administrative Summon Notice'} - Ref: ${summonReference}`,
    html
  });
};

