import React from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { FaEnvelope, FaPhone, FaMapMarkerAlt, FaClock } from "react-icons/fa";
import apiClient from "../api/client";
import Footer from "./Footer";

const ContactInfo = ({ icon: Icon, title, content }) => (
  <div className="flex items-start gap-4 p-6 surface-card">
    <div className="p-3 bg-parchment dark:bg-umber-soft rounded-xl text-clay-500 dark:text-clay-400 shrink-0">
      <Icon className="w-4 h-4" />
    </div>
    <div>
      <h3 className="text-sm font-semibold text-ink dark:text-[#F4EFE8] mb-1">
        {title}
      </h3>
      <p className="text-sm text-stone-600 dark:text-stone-400">{content}</p>
    </div>
  </div>
);

const InputField = React.forwardRef(({ label, error, ...props }, ref) => (
  <div>
    <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
      {label}
    </label>
    <input ref={ref} className="input-editorial" {...props} />
    {error && <span className="text-red-600 dark:text-red-400 text-xs mt-1.5 block">{error}</span>}
  </div>
));
InputField.displayName = "InputField";

function Contact() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    try {
      const response = await apiClient.post("/contact", data);
      if (response.data) {
        toast.success("Message sent. We'll get back to you soon.");
        reset();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Failed to send message. Please try again."
      );
      console.log("Contact Form Error:", error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper dark:bg-espresso">
      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="max-w-2xl mb-12">
          <p className="eyebrow mb-2.5">Reader Support</p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink dark:text-[#F4EFE8] mb-4">
            Get in touch
          </h1>
          <p className="text-stone-600 dark:text-stone-400 text-base leading-relaxed">
            Have a question about an order, delivery, or bulk request? Drop us a note and our team will respond promptly.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5 mb-12">
          <ContactInfo icon={FaPhone} title="Phone" content="+1 (555) 123-4567" />
          <ContactInfo icon={FaEnvelope} title="Email" content="support@bookwonder.com" />
          <ContactInfo icon={FaClock} title="Hours" content="Mon – Fri, 9:00 AM – 6:00 PM" />
        </div>

        <div className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 surface-card p-6 sm:p-10">
            <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8] mb-6">
              Send us a message
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                <InputField
                  label="Full Name"
                  type="text"
                  placeholder="Jane Doe"
                  {...register("name", { required: "Name is required" })}
                  error={errors.name?.message}
                />
                <InputField
                  label="Email"
                  type="email"
                  placeholder="jane@example.com"
                  {...register("email", {
                    required: "Email is required",
                    pattern: {
                      value: /^\S+@\S+$/i,
                      message: "Please enter a valid email",
                    },
                  })}
                  error={errors.email?.message}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
                  Subject
                </label>
                <select
                  className="input-editorial"
                  {...register("subject", {
                    required: "Please select a subject",
                  })}
                >
                  <option value="">Select a subject</option>
                  <option value="order">Order Inquiry</option>
                  <option value="delivery">Delivery Status</option>
                  <option value="returns">Returns &amp; Refunds</option>
                  <option value="bulk">Bulk Orders</option>
                  <option value="other">Other</option>
                </select>
                {errors.subject && (
                  <span className="text-red-600 dark:text-red-400 text-xs mt-1.5 block">
                    {errors.subject.message}
                  </span>
                )}
              </div>

              <InputField
                label="Order Number (Optional)"
                type="text"
                placeholder="e.g., ORD-1234"
                {...register("orderNumber")}
              />

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
                  Message
                </label>
                <textarea
                  className="input-editorial resize-none"
                  rows="4"
                  placeholder="How can we help?"
                  {...register("message", { required: "Message is required" })}
                />
                {errors.message && (
                  <span className="text-red-600 dark:text-red-400 text-xs mt-1.5 block">
                    {errors.message.message}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary w-full !py-3.5"
              >
                {isSubmitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 surface-card p-6 sm:p-10 flex flex-col justify-between gap-8">
            <div>
              <h2 className="font-display text-2xl font-medium text-ink dark:text-[#F4EFE8] mb-5">
                Visit our reading room
              </h2>
              <div className="flex items-start gap-4">
                <div className="p-3 bg-parchment dark:bg-umber-soft rounded-xl text-clay-500 dark:text-clay-400 shrink-0">
                  <FaMapMarkerAlt className="w-4 h-4" />
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  <span className="font-semibold text-ink dark:text-[#F4EFE8] block mb-1">
                    bookWonder Flagship
                  </span>
                  123 Bookstore Street
                  <br />
                  Literary District
                  <br />
                  Reading City, RC 12345
                </p>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-line dark:border-line-dark">
              <img
                src="/hero-books.jpg"
                alt="Warm morning light over curated books at bookWonder"
                className="w-full h-56 object-cover"
              />
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default Contact;
