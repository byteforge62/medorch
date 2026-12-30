// Shared visual language for every outbound MedOrch email.
// Colours mirror src/app/globals.css (clinical cobalt + bio-teal on porcelain)
// and the mark mirrors src/components/shared/Brand.tsx.
//
// Email clients are not browsers: no external CSS, flexbox, grid or custom
// fonts. Everything is inline-styled, table-based and degrades to system fonts.

const palette = {
  canvas: "#eef3f9",
  paper: "#f4f7fa",
  sheet: "#ffffff",
  ink: "#0f172a",
  inkSecondary: "#475569",
  inkMuted: "#64748b",
  rule: "#e2e8f0",
  cobalt: "#1d4ed8",
  cobaltSoft: "#dbeafe",
  teal: "#0d9488",
  tealSoft: "#ccfbf1",
  rail: "#0f172a",
  railMuted: "#94a3b8",
} as const;

const font =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// The MedOrch mark: cobalt plate, clinical cross, bio-teal ECG pulse.
// The wrapper keeps a cobalt square if a client strips inline SVG.
const brandMark = `
<div style="width:40px;height:40px;background-color:${palette.cobalt};border-radius:11px;font-size:0;line-height:0;">
  <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 48 48" fill="none" role="img" aria-label="MedOrch">
    <rect width="48" height="48" rx="13" fill="${palette.cobalt}" />
    <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="12.25" stroke="rgba(255,255,255,0.16)" stroke-width="1.5" />
    <path d="M21 11.5h6v7.2h7.2v6H27v7.2h-6v-7.2h-7.2v-6H21z" fill="#f8fbff" />
    <path d="M6 30.5h7.6l2.9-6.2 3.9 12 3.4-8.6 2.4 2.8h5.4" stroke="#99f6e4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M31.5 30.5h4.2l2.1-3.4 2.7 3.4h1.5" stroke="#99f6e4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.75" />
  </svg>
</div>`;

export type BrandedEmail = {
  subject: string;
  html: string;
  text: string;
};

type LayoutInput = {
  preheader: string;
  title: string;
  eyebrow: string;
  heading: string;
  greeting: string;
  paragraphs: readonly string[];
  ctaLabel: string;
  ctaUrl: string;
  code?: string;
  codeLabel?: string;
  expiryMinutes: number;
  expiryNote: string;
  securityNote: string;
};

function layout({
  preheader,
  title,
  eyebrow,
  heading,
  greeting,
  paragraphs,
  ctaLabel,
  ctaUrl,
  code,
  codeLabel = "Verification code",
  expiryMinutes,
  expiryNote,
  securityNote,
}: LayoutInput): string {
  const href = escapeHtml(ctaUrl);
  const bodyCopy = paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:14px 0 0;font-family:${font};font-size:14px;line-height:1.7;color:${palette.inkSecondary};">${escapeHtml(paragraph)}</p>`,
    )
    .join("");

  const codeBlock = code
    ? `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0;">
                <tr>
                  <td align="center" style="background-color:${palette.paper};border:1px solid ${palette.rule};border-radius:14px;padding:20px 16px;">
                    <p style="margin:0;font-family:${font};font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${palette.inkMuted};">${escapeHtml(codeLabel)}</p>
                    <p style="margin:10px 0 0;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:34px;font-weight:700;letter-spacing:0.32em;color:${palette.ink};">${escapeHtml(code)}</p>
                  </td>
                </tr>
              </table>`
    : "";

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light" />
  <title>${escapeHtml(title)}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .email-shell { padding: 18px 10px !important; }
      .email-head { padding: 20px 22px !important; }
      .email-body { padding: 30px 22px 26px !important; }
      .email-foot { padding: 20px 22px !important; }
      .email-heading { font-size: 24px !important; }
      .email-cta a { display: block !important; padding: 15px 18px !important; }
      .email-pill { display: none !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${palette.canvas};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${palette.canvas};">
    <tr>
      <td align="center" class="email-shell" style="padding:36px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:separate;">

          <!-- Brand accent: cobalt to bio-teal -->
          <tr>
            <td width="62%" height="5" style="height:5px;background-color:${palette.cobalt};border-radius:18px 0 0 0;font-size:0;line-height:0;">&nbsp;</td>
            <td width="38%" height="5" style="height:5px;background-color:${palette.teal};border-radius:0 18px 0 0;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <!-- Masthead -->
          <tr>
            <td class="email-head" style="background-color:${palette.rail};padding:24px 34px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" valign="middle">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td valign="middle" style="padding-right:12px;">${brandMark}</td>
                        <td valign="middle">
                          <div style="font-family:${font};font-size:19px;font-weight:800;letter-spacing:-0.04em;color:#ffffff;line-height:1.1;">Med<span style="color:${palette.tealSoft};">Orch</span></div>
                          <div style="font-family:${font};font-size:9px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:${palette.railMuted};padding-top:4px;">Operating theatre orchestration</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td class="email-pill" align="right" valign="middle">
                    <span style="display:inline-block;border:1px solid rgba(255,255,255,0.18);border-radius:999px;padding:6px 11px;font-family:${font};font-size:9px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#cbd5e1;">Secure account</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td class="email-body" style="background-color:${palette.sheet};padding:40px 38px 34px;border-left:1px solid ${palette.rule};border-right:1px solid ${palette.rule};">
              <p style="margin:0;font-family:${font};font-size:10px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${palette.cobalt};">${escapeHtml(eyebrow)}</p>
              <h1 class="email-heading" style="margin:12px 0 0;font-family:${font};font-size:28px;line-height:1.14;font-weight:800;letter-spacing:-0.035em;color:${palette.ink};">${escapeHtml(heading)}</h1>
              <p style="margin:22px 0 0;font-family:${font};font-size:15px;line-height:1.7;color:${palette.ink};">${escapeHtml(greeting)}</p>
              ${bodyCopy}
              ${codeBlock}

              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;">
                <tr>
                  <td class="email-cta" align="center" bgcolor="${palette.cobalt}" style="background-color:${palette.cobalt};border-radius:12px;">
                    <a href="${href}" target="_blank" rel="noopener" style="display:inline-block;padding:15px 30px;font-family:${font};font-size:14px;font-weight:700;letter-spacing:-0.01em;color:#ffffff;text-decoration:none;border-radius:12px;">${escapeHtml(ctaLabel)} &nbsp;&rarr;</a>
                  </td>
                </tr>
              </table>

              <p style="margin:24px 0 0;font-family:${font};font-size:12px;line-height:1.65;color:${palette.inkMuted};">If the button does not work, copy this link into your browser:</p>
              <p style="margin:6px 0 0;font-family:${font};font-size:12px;line-height:1.6;word-break:break-all;"><a href="${href}" target="_blank" rel="noopener" style="color:${palette.cobalt};text-decoration:underline;">${href}</a></p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0;background-color:${palette.paper};border-left:3px solid ${palette.teal};border-radius:0 10px 10px 0;">
                <tr>
                  <td style="padding:15px 16px;">
                    <p style="margin:0;font-family:${font};font-size:12px;font-weight:700;line-height:1.5;color:${palette.ink};">This ${code ? "code" : "link"} expires in ${expiryMinutes} minutes.</p>
                    <p style="margin:6px 0 0;font-family:${font};font-size:12px;line-height:1.6;color:${palette.inkSecondary};">${escapeHtml(expiryNote)}</p>
                  </td>
                </tr>
              </table>

              <p style="margin:22px 0 0;font-family:${font};font-size:13px;line-height:1.7;color:${palette.inkSecondary};">&mdash; The MedOrch Team</p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="email-foot" style="background-color:${palette.paper};padding:24px 38px;border:1px solid ${palette.rule};border-top:0;border-radius:0 0 18px 18px;">
              <p style="margin:0;font-family:${font};font-size:12px;font-weight:800;letter-spacing:-0.02em;color:${palette.ink};">Med<span style="color:${palette.cobalt};">Orch</span></p>
              <p style="margin:7px 0 0;font-family:${font};font-size:11px;line-height:1.65;color:${palette.inkMuted};">${escapeHtml(securityNote)}</p>
              <p style="margin:16px 0 0;padding-top:14px;border-top:1px solid ${palette.rule};font-family:${font};font-size:10px;line-height:1.7;color:${palette.inkMuted};">This is an automated message from MedOrch. Please do not reply. &copy; 2026 MedOrch.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function verificationEmail({
  name,
  url,
  expiryMinutes,
}: {
  name: string;
  url: string;
  expiryMinutes: number;
}): BrandedEmail {
  const subject = "Verify your MedOrch email address";

  return {
    subject,
    html: layout({
      preheader: `Confirm your email address to activate your MedOrch account. This link expires in ${expiryMinutes} minutes.`,
      title: subject,
      eyebrow: "Account verification",
      heading: "Verify your email address",
      greeting: `Hello ${name},`,
      paragraphs: [
        "Thank you for registering with MedOrch. Confirm this email address so your account, appointments and theatre updates stay secure.",
      ],
      ctaLabel: "Verify email address",
      ctaUrl: url,
      expiryMinutes,
      expiryNote:
        "After verification, your account remains pending until an administrator approves it.",
      securityNote:
        "If you did not register for MedOrch, you can safely ignore this email. No account changes were made.",
    }),
    text: [
      `Hello ${name},`,
      "",
      "Thank you for registering with MedOrch.",
      "",
      "Verify your email address using the following link:",
      url,
      "",
      `This link expires in ${expiryMinutes} minutes.`,
      "",
      "After verification, your account will remain pending",
      "until an administrator approves it.",
      "",
      "If you did not register for MedOrch, ignore this email.",
      "",
      "MedOrch Team",
    ].join("\n"),
  };
}

export function passwordResetEmail({
  name,
  code,
  url,
  expiryMinutes,
}: {
  name: string;
  code: string;
  url: string;
  expiryMinutes: number;
}): BrandedEmail {
  const subject = "Your MedOrch password reset code";

  return {
    subject,
    html: layout({
      preheader: `Your MedOrch password reset code is ${code}. It expires in ${expiryMinutes} minutes.`,
      title: subject,
      eyebrow: "Password reset",
      heading: "Reset your password",
      greeting: `Hello ${name},`,
      paragraphs: [
        "We received a request to reset the password for your MedOrch account. Enter the code below on the reset page, then choose a new password. Only someone with access to this mailbox can read this code.",
      ],
      code,
      codeLabel: "Password reset code",
      ctaLabel: "Enter reset code",
      ctaUrl: url,
      expiryMinutes,
      expiryNote:
        "If you did not request this reset, no action is needed. Your password stays the same.",
      securityNote:
        "MedOrch will never ask you for your password by email. If you did not request this reset, you can safely ignore this message.",
    }),
    text: [
      `Hello ${name},`,
      "",
      "We received a request to reset your MedOrch password.",
      `Your password reset code is: ${code}`,
      "",
      `Enter the code at: ${url}`,
      "",
      `This code expires in ${expiryMinutes} minutes.`,
      "If you did not request this reset, you can ignore this email.",
      "",
      "MedOrch Team",
    ].join("\n"),
  };
}
