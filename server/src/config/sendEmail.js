// import { Resend } from "resend";
// import dotenv from 'dotenv';
// dotenv.config();

// const resend = new Resend(process.env.RESEND_API_KEY);

// const sendEmail = async ({ to, subject, html }) => {
//     try {
//         const { data, error } = await resend.emails.send({
//             from: 'Blinkit <onboarding@resend.dev>',
//             to: to,
//             subject: subject,
//             html: html
//         });
//         if (error) {
//             console.log(error);
//         }

//         return data;

//     } catch (error) {
//         console.log(error);
//     }
// }

// export default sendEmail;


import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: `"HomeDecor" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });

    console.log("Email sent:", info.messageId);

    return info;
  } catch (error) {
    console.error("Email Error:", error);
    throw error;
  }
};

export default sendEmail;