"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

const FORM_ENDPOINT = "https://api.web3forms.com/submit";

type Status = "idle" | "sending" | "sent" | "error";

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <span></span>
      <span></span>
      <span></span>
    </span>
  );
}

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setStatus("sending");
    setError("");

    const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY;
    if (!accessKey) {
      setStatus("error");
      setError("Contact form is not configured yet. Please try again shortly.");
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          access_key: accessKey,
          name,
          email,
          message,
          subject: `Phonwa walkthrough — ${name}`,
          from_name: "Phonwa",
          replyto: email,
          botcheck: false,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not send your message. Please try again.");
      }

      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setStatus("error");
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("That took too long. Please try again.");
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return (
    <div className="phonwa-home phonwa-contact">
      <div className="site-shell">
        <header className="site-header" id="top">
          <Link className="brand" href="/" aria-label="Phonwa home">
            <BrandMark />
            <span className="brand-name">phonwa</span>
          </Link>
          <div className="header-actions">
            <Link className="text-link" href="/">
              ← Back to home
            </Link>
          </div>
        </header>

        <main className="contact-main section-pad">
          <div className="contact-copy">
            <div className="eyebrow">
              <span className="eyebrow-line"></span> Book a walkthrough
            </div>
            <h1>
              Tell us what you need.
              <br />
              <em>We’ll take it from there.</em>
            </h1>
            <p className="contact-lede">
              Share a short note about your business and what you want the first agent to handle.
            </p>
          </div>

          {status === "sent" ? (
            <div className="contact-card contact-success" role="status">
              <h2>Message sent</h2>
              <p>Thanks — we’ll get back to you soon.</p>
              <button type="button" className="button button-dark" onClick={() => setStatus("idle")}>
                Send another
              </button>
            </div>
          ) : (
            <form className="contact-card contact-form" onSubmit={onSubmit} noValidate>
              <label className="contact-field">
                <span>Name</span>
                <input
                  name="name"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </label>
              <label className="contact-field">
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </label>
              <label className="contact-field">
                <span>Message</span>
                <textarea
                  name="message"
                  required
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="What should your first Phonwa agent do?"
                />
              </label>
              {status === "error" ? (
                <p className="contact-error" role="alert">
                  {error}
                </p>
              ) : null}
              <button className="button button-dark" type="submit" disabled={status === "sending"}>
                {status === "sending" ? "Sending…" : "Send message"}
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
