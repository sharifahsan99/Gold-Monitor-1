import React, { useState, useEffect } from "react";
import { Mail, Phone, MapPin, Clock, Send, CheckCircle, AlertCircle, HelpCircle, MessageSquare } from "lucide-react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import Breadcrumb from "./Breadcrumb";
import { saveContactMessage } from "../lib/contactStore";

interface ContactUsProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function ContactUs({ onNavigateToScreen }: ContactUsProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    category: "General Inquiry",
    subject: "",
    message: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    document.title = "Contact Us - GoldMonitor Team & Support";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (errorMessage) setErrorMessage("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const nameClean = (formData.name || "").trim();
    const emailClean = (formData.email || "").trim();
    const msgClean = (formData.message || "").trim();
    const subClean = (formData.subject || "").trim();

    if (!nameClean || !emailClean || !msgClean) {
      setErrorMessage("Please fill in all required fields (Name, Email, Message).");
      return;
    }

    if (!emailClean.includes("@") || !emailClean.includes(".")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      saveContactMessage({
        name: nameClean,
        email: emailClean,
        category: formData.category,
        subject: subClean || formData.category,
        message: msgClean,
      });
    } catch (err) {
      console.error(err);
    }

    // Simulate network submission
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      setFormData({
        name: "",
        email: "",
        category: "General Inquiry",
        subject: "",
        message: "",
      });
    }, 800);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/60 dark:bg-zinc-950 text-[#0b1c30] dark:text-zinc-100 font-sans transition-colors duration-200">
      <HeaderNavbar activeScreen="contact" onNavigateToScreen={onNavigateToScreen} />
      
      {/* Header Banner */}
      <section className="bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-transparent border-b border-slate-200/60 dark:border-zinc-800/80 pt-4 sm:pt-5 pb-8 md:pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Breadcrumb Navigation: Home > Contact Us */}
          <Breadcrumb
            onNavigateToScreen={onNavigateToScreen}
            items={[
              { label: "Home", screen: "prices" },
              { label: "Contact Us", isCurrent: true }
            ]}
          />

          <div className="max-w-5xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-300/40 dark:border-amber-500/20 text-xs font-extrabold uppercase tracking-widest">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Get In Touch</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-[#0b1c30] dark:text-white">
              Contact GoldMonitor
            </h1>
            <p className="text-slate-600 dark:text-zinc-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed font-medium">
              Have questions about live gold prices, regional rate methodologies, API data feeds, or press inquiries? Our specialized financial desk is here to assist you.
            </p>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12 w-full">
        
        {/* Contact Grid: Form & Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Form (7 cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-[#0b1c30] dark:text-white">
                Send Us a Message
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                Fill out the form below and our market team will respond within 24 hours.
              </p>
            </div>

            {isSubmitted ? (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-6 text-center space-y-3 animate-in fade-in duration-200">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="text-base font-extrabold text-emerald-900 dark:text-emerald-200">
                  Message Delivered Successfully!
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 max-w-md mx-auto leading-relaxed">
                  Thank you for reaching out. We have received your query and sent a confirmation to your email address.
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-semibold">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300">
                      Your Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      placeholder="e.g. John Doe"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700/80 rounded-xl text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium transition-all"
                      required
                    />
                  </div>

                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      placeholder="e.g. john@example.com"
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700/80 rounded-xl text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium transition-all"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Category */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300">
                      Inquiry Category
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700/80 rounded-xl text-xs text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium transition-all cursor-pointer"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Price Data Feedback">Price Data & Market Feedback</option>
                      <option value="API & Business Partnerships">API & Business Partnerships</option>
                      <option value="Press & Media">Press & Media Enquiries</option>
                      <option value="Technical Support">Technical Support</option>
                    </select>
                  </div>

                  {/* Subject */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300">
                      Subject
                    </label>
                    <input
                      type="text"
                      name="subject"
                      placeholder="e.g. Inquiry regarding BD 22K rates"
                      value={formData.subject}
                      onChange={handleChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700/80 rounded-xl text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium transition-all"
                    />
                  </div>
                </div>

                {/* Message */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300">
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    rows={5}
                    placeholder="Describe your inquiry or feedback in detail..."
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700/80 rounded-xl text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 font-medium transition-all resize-none"
                    required
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-6 py-3 bg-[#765b00] hover:bg-[#8d6d00] dark:bg-[#a88523] dark:hover:bg-[#b89530] text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Sending Message...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Information Cards (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Direct Channels Card */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-6 shadow-sm space-y-5">
              <h3 className="text-base font-extrabold text-[#0b1c30] dark:text-white pb-3 border-b border-slate-100 dark:border-zinc-800">
                Direct Contact Channels
              </h3>

              <div className="space-y-4 text-xs">
                {/* Email */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-800 dark:text-zinc-200">Email Enquiries</h4>
                    <p className="text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">support@goldmonitor.org</p>
                    <p className="text-slate-400 dark:text-zinc-500 text-[10px] mt-0.5">Mon - Fri: 24/5 Live Desk</p>
                  </div>
                </div>

                {/* Operating Hours */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-800 dark:text-zinc-200">Response SLA</h4>
                    <p className="text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">Under 24 Hours Response Time</p>
                    <p className="text-slate-400 dark:text-zinc-500 text-[10px] mt-0.5">Urgent market alerts handled round-the-clock</p>
                  </div>
                </div>

                {/* Regional Offices */}
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-800 dark:text-zinc-200">Global Coverage</h4>
                    <p className="text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">Monitoring 120+ Global Exchanges</p>
                    <p className="text-slate-400 dark:text-zinc-500 text-[10px] mt-0.5">London • Singapore • Dhaka • Dubai • Mumbai</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Support Tips Card */}
            <div className="bg-gradient-to-br from-[#0b1c30] to-slate-900 text-white rounded-3xl p-6 shadow-md space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs uppercase tracking-wider">
                <HelpCircle className="w-4 h-4" />
                <span>Quick Help</span>
              </div>
              <h4 className="font-extrabold text-sm">Need Instant Rate Information?</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Check our live Country Directory or use our custom Gold Calculator to instantly convert weight and karat value in real-time.
              </p>
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => onNavigateToScreen("countries")}
                  className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-lg text-xs font-bold transition-all cursor-pointer border border-amber-500/30"
                >
                  Country Directory
                </button>
                <button
                  onClick={() => onNavigateToScreen("calculator")}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  Gold Calculator
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* Frequently Asked Questions */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <h3 className="text-lg font-extrabold text-[#0b1c30] dark:text-white">
              Frequently Asked Questions
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Quick answers to common inquiries about GoldMonitor platform data.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800 space-y-1">
              <h4 className="font-extrabold text-[#0b1c30] dark:text-zinc-100">
                How often are gold prices updated on GoldMonitor?
              </h4>
              <p className="text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
                Spot market rates are synced every 60 seconds during live trading hours. Localized association prices (such as BAJUS in Bangladesh or IBJA in India) update automatically upon official release.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800 space-y-1">
              <h4 className="font-extrabold text-[#0b1c30] dark:text-zinc-100">
                Can I request custom historical price data?
              </h4>
              <p className="text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
                Yes! Please send an email to support@goldmonitor.org specifying your required date range, currency, and karat specifications for institutional exports.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800 space-y-1">
              <h4 className="font-extrabold text-[#0b1c30] dark:text-zinc-100">
                How can I report a pricing discrepancy?
              </h4>
              <p className="text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
                Select "Price Data & Market Feedback" in the form above and provide the country, carat rate, and reference link so our verification team can inspect it immediately.
              </p>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800 space-y-1">
              <h4 className="font-extrabold text-[#0b1c30] dark:text-zinc-100">
                Is GoldMonitor API available for developers?
              </h4>
              <p className="text-slate-500 dark:text-zinc-400 leading-relaxed font-medium">
                We offer commercial API endpoints with JSON feeds for web apps, jewellery stores, and financial portals. Select "API & Business Partnerships" to receive access documentation.
              </p>
            </div>
          </div>
        </div>

      </main>

      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
