import nodemailer from 'nodemailer';
import dotenv from "dotenv";
dotenv.config();

const smtp = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    requireTLS: true,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

export const transporter = {
    async sendMail(message) {
        const { RESEND_API_KEY, EMAIL_FROM } = process.env;
        if (!RESEND_API_KEY) return smtp.sendMail(message);
        if (!EMAIL_FROM) throw new Error("EMAIL_FROM is required with Resend");

        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${RESEND_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: EMAIL_FROM,
                to: [message.to],
                subject: message.subject,
                html: message.html,
                text: message.text,
                reply_to: message.replyTo,
            }),
            signal: AbortSignal.timeout(12000),
        });
        if (!response.ok) {
            await response.body?.cancel();
            throw new Error(`Email API rejected the request (HTTP ${response.status})`);
        }
        return response.json();
    },
};
