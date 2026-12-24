import { transporter } from "../config/nodemailer.js";
import { escapeHtml } from "./sanitize.js";

const getPrimaryFrontendUrl = () =>
  String(process.env.FRONTEND_URL || "")
    .split(",")
    .map((u) => u.trim())
    .filter(Boolean)[0] || "http://localhost:5173";

export const sendOrderConfirmationEmail = async (userEmail, order) => {
  const subtotal =
    Number(order.subtotal) ||
    order.books.reduce((total, item) => total + item.price * item.quantity, 0);
  const discount = Number(order.discountAmount || 0);
  const shipping = Number(order.shippingCost || 0);
  const tax = Number(order.taxAmount || 0);
  const total = Number(order.totalAmount || subtotal - discount + shipping + tax);

  const orderItemsHtml = order.books
    .map(
      (item) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #E5DFD4; word-break: break-word;">${escapeHtml(item.book?.name || "Book")}</td>
      <td style="padding: 10px; border-bottom: 1px solid #E5DFD4; text-align: center;">${Number(item.quantity)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #E5DFD4; text-align: right;">$${Number(item.price).toFixed(2)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #E5DFD4; text-align: right;">$${(Number(item.price) * Number(item.quantity)).toFixed(2)}</td>
    </tr>
  `
    )
    .join("");

  const safeOrderId = escapeHtml(order._id);
  const safeOrderUrl = escapeHtml(`${getPrimaryFrontendUrl()}/orders/${order._id}`);
  const safePaymentRef = escapeHtml(order.paymentReference || "N/A");

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: userEmail,
    subject: `bookWonder Order Confirmation #${String(order._id).slice(-8).toUpperCase()}`,
    html: `
      <div style="max-width: 600px; margin: 0 auto; padding: 24px; font-family: Arial, sans-serif; background: #FAF8F5; color: #1C1917;">
        <div style="background: #FFFFFF; padding: 28px; border-radius: 12px; border: 1px solid #E5DFD4;">
          <h1 style="font-family: Georgia, serif; color: #1C1917; font-size: 24px; margin: 0 0 8px 0;">Thank you for your order.</h1>
          <p style="color: #57534E; font-size: 13px; margin: 0 0 20px 0;">Order ID: ${safeOrderId} · Payment Ref: ${safePaymentRef}</p>

          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
            <thead>
              <tr style="background-color: #F1ECE3;">
                <th style="padding: 10px; text-align: left;">Book</th>
                <th style="padding: 10px; text-align: center;">Qty</th>
                <th style="padding: 10px; text-align: right;">Price</th>
                <th style="padding: 10px; text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>${orderItemsHtml}</tbody>
            <tfoot>
              <tr><td colspan="3" style="padding: 8px 10px; text-align: right; color: #57534E;">Subtotal</td><td style="padding: 8px 10px; text-align: right;">$${subtotal.toFixed(2)}</td></tr>
              ${discount > 0 ? `<tr><td colspan="3" style="padding: 4px 10px; text-align: right; color: #2D5A45;">Discount (${escapeHtml(order.couponCode || "")})</td><td style="padding: 4px 10px; text-align: right; color: #2D5A45;">-$${discount.toFixed(2)}</td></tr>` : ""}
              <tr><td colspan="3" style="padding: 4px 10px; text-align: right; color: #57534E;">Shipping</td><td style="padding: 4px 10px; text-align: right;">${shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}</td></tr>
              <tr><td colspan="3" style="padding: 4px 10px; text-align: right; color: #57534E;">Tax</td><td style="padding: 4px 10px; text-align: right;">$${tax.toFixed(2)}</td></tr>
              <tr><td colspan="3" style="padding: 10px; text-align: right; font-weight: bold; border-top: 1px solid #E5DFD4;">Total Paid</td><td style="padding: 10px; font-weight: bold; text-align: right; border-top: 1px solid #E5DFD4;">$${total.toFixed(2)}</td></tr>
            </tfoot>
          </table>

          <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid #E5DFD4; font-size: 13px; color: #57534E;">
            <strong style="color: #1C1917;">Shipping Address:</strong><br/>
            ${escapeHtml(order.shippingAddress.street)}<br/>
            ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} ${escapeHtml(order.shippingAddress.zipCode)}<br/>
            ${escapeHtml(order.shippingAddress.country)}
          </div>

          <div style="text-align: center; margin-top: 26px;">
            <a href="${safeOrderUrl}" style="display: inline-block; background: #1C1917; color: #FAF8F5; padding: 12px 28px; text-decoration: none; border-radius: 999px; font-weight: 600; font-size: 13px;">
              View Order &amp; Invoice
            </a>
          </div>
        </div>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};