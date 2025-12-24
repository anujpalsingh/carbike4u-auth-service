import nodemailer from "nodemailer";

export const sendOtpEmail = async ({ to, subject, text,html}) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",  // or SMTP config
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      text,
      html,
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.log("Error sending email:", error);
    throw error;
  }
};
