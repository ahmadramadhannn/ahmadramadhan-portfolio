import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Check, Copy, Mail, Send, Sparkles, X } from 'lucide-react';
import { PROFILE } from '../data/portfolio';
import { sound } from '../utils/audio';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitted?: (origin?: { x?: number; y?: number }) => void;
  onCopied?: (origin?: { x?: number; y?: number }) => void;
}

interface FormErrors {
  email?: string;
  subject?: string;
  message?: string;
}

const SUBJECT_SUGGESTIONS = ['Say hello', 'Project question', 'Just chatting'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactModal({
  isOpen,
  onClose,
  onSubmitted,
  onCopied,
}: ContactModalProps) {
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [copiedNote, setCopiedNote] = useState(false);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const submitButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        sound.playCloseModal();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      emailInputRef.current?.focus();
    }, 40);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmedEmail = email.trim();
  const trimmedSubject = subject.trim();
  const trimmedMessage = message.trim();

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!trimmedEmail) {
      next.email = 'Please share your email so I can reply.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      next.email = 'That email address looks a little off — mind checking it?';
    }
    if (!trimmedSubject) {
      next.subject = 'Add a short subject so I know what it is about.';
    }
    if (!trimmedMessage) {
      next.message = 'Write a quick note before sending.';
    } else if (trimmedMessage.length < 8) {
      next.message = 'A few more words would be lovely (at least 8 characters).';
    }
    return next;
  };

  const handleClose = () => {
    sound.playCloseModal();
    onClose();
  };

  const handleSelectSuggestion = (label: string) => {
    sound.playSelect();
    setSubject(label);
    if (errors.subject) {
      setErrors((prev) => ({ ...prev, subject: undefined }));
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      sound.playClick();
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitted(true);
    setCopiedNote(false);
    sound.playMilestone();

    const btn = submitButtonRef.current;
    if (btn) {
      const rect = btn.getBoundingClientRect();
      onSubmitted?.({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
    } else {
      onSubmitted?.();
    }
  };

  const formattedDraft = `From: ${trimmedEmail}\nSubject: ${trimmedSubject}\n\n${trimmedMessage}`;
  const mailtoHref = `mailto:${PROFILE.email}?subject=${encodeURIComponent(
    trimmedSubject
  )}&body=${encodeURIComponent(`${trimmedMessage}\n\n—\nReply to: ${trimmedEmail}`)}`;

  const handleCopyDraft = async (event: MouseEvent<HTMLButtonElement>) => {
    sound.playCopy();
    const rect = event.currentTarget.getBoundingClientRect();
    onCopied?.({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    try {
      await navigator.clipboard.writeText(formattedDraft);
    } catch {
      // Clipboard may be restricted in some preview iframes; still confirm visually
    }
    setCopiedNote(true);
    window.setTimeout(() => setCopiedNote(false), 2200);
  };

  const handleReset = () => {
    sound.playClick();
    setEmail('');
    setSubject('');
    setMessage('');
    setErrors({});
    setSubmitted(false);
    setCopiedNote(false);
    window.setTimeout(() => {
      emailInputRef.current?.focus();
    }, 40);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#23180f]/60 p-4 sm:p-6"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-sun-border bg-sun-canvas shadow-2xl animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close contact form"
          className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-sun-ink shadow-sm border border-sun-border hover:bg-sun-surface transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 sm:p-8">
          {!submitted ? (
            <>
              <div className="mb-6 pr-10">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-sun-amber mb-2">
                  <Sparkles className="h-3.5 w-3.5" />
                  Say hello
                </p>
                <h3
                  id="contact-modal-title"
                  className="font-display text-3xl font-semibold tracking-tight text-sun-ink mb-2"
                >
                  Write a quick note
                </h3>
                <p className="text-sm leading-relaxed text-sun-muted">
                  Questions about a project, a friendly idea, or just stopping by
                  — I always enjoy hearing from curious people.
                </p>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-sm font-semibold text-sun-ink mb-1.5"
                  >
                    Your email
                  </label>
                  <input
                    ref={emailInputRef}
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) {
                        setErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-sun-ink placeholder:text-sun-muted/60 focus:outline-none focus:ring-2 focus:ring-sun-amber/50 transition-colors ${
                      errors.email ? 'border-sun-coral' : 'border-sun-border-strong'
                    }`}
                  />
                  {errors.email && (
                    <p
                      id="contact-email-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-sun-coral"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="contact-subject"
                      className="text-sm font-semibold text-sun-ink"
                    >
                      Subject
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {SUBJECT_SUGGESTIONS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => handleSelectSuggestion(item)}
                          className={`rounded-md border px-2 py-0.5 text-xs transition-colors cursor-pointer ${
                            subject === item
                              ? 'border-sun-amber bg-sun-amber-light text-sun-ink font-medium'
                              : 'border-sun-border bg-white text-sun-muted hover:text-sun-ink hover:bg-sun-surface'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    placeholder="What is on your mind?"
                    value={subject}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      if (errors.subject) {
                        setErrors((prev) => ({ ...prev, subject: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
                    className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-sun-ink placeholder:text-sun-muted/60 focus:outline-none focus:ring-2 focus:ring-sun-amber/50 transition-colors ${
                      errors.subject ? 'border-sun-coral' : 'border-sun-border-strong'
                    }`}
                  />
                  {errors.subject && (
                    <p
                      id="contact-subject-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-sun-coral"
                    >
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="contact-message"
                      className="text-sm font-semibold text-sun-ink"
                    >
                      Message
                    </label>
                    <span className="font-mono text-xs text-sun-muted/80 tabular-nums">
                      {message.length}/600
                    </span>
                  </div>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    maxLength={600}
                    placeholder="Hi Ahmad, I loved exploring your 3D journey..."
                    value={message}
                    onChange={(e) => {
                      setMessage(e.target.value);
                      if (errors.message) {
                        setErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    className={`w-full resize-none rounded-xl border bg-white px-4 py-3 text-sm leading-relaxed text-sun-ink placeholder:text-sun-muted/60 focus:outline-none focus:ring-2 focus:ring-sun-amber/50 transition-colors ${
                      errors.message ? 'border-sun-coral' : 'border-sun-border-strong'
                    }`}
                  />
                  {errors.message && (
                    <p
                      id="contact-message-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-sun-coral"
                    >
                      {errors.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    ref={submitButtonRef}
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-sun-amber px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#cf7b00] transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    Prepare message
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex items-center gap-2 rounded-lg border border-sun-border-strong bg-white px-5 py-2.5 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="pr-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-sun-teal-light text-sun-teal">
                <Check className="h-6 w-6" />
              </div>

              <h3
                id="contact-modal-title"
                className="font-display text-3xl font-semibold tracking-tight text-sun-ink mb-2"
              >
                Your note is ready!
              </h3>
              <p className="text-sm leading-relaxed text-sun-muted mb-5">
                Since this portfolio has no mail server yet, open your drafted
                note in your email app or copy it below to send straight to{' '}
                <span className="font-medium text-sun-ink">{PROFILE.email}</span>.
              </p>

              <div className="mb-6 rounded-xl border border-sun-border bg-sun-surface p-4 text-sm">
                <p className="text-xs text-sun-muted mb-1">
                  From: <span className="text-sun-ink font-medium">{trimmedEmail}</span>
                </p>
                <p className="text-xs text-sun-muted mb-3">
                  Subject: <span className="text-sun-ink font-medium">{trimmedSubject}</span>
                </p>
                <p className="whitespace-pre-wrap leading-relaxed text-sun-ink border-t border-sun-border pt-3">
                  {trimmedMessage}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={mailtoHref}
                  onClick={() => sound.playClick()}
                  className="inline-flex items-center gap-2 rounded-lg bg-sun-amber px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#cf7b00] transition-colors"
                >
                  <Mail className="h-4 w-4" />
                  Open in email app
                </a>
                <button
                  type="button"
                  onClick={handleCopyDraft}
                  className="inline-flex items-center gap-2 rounded-lg border border-sun-border-strong bg-white px-4 py-2.5 text-sm font-semibold text-sun-ink hover:bg-sun-surface transition-colors cursor-pointer"
                >
                  {copiedNote ? (
                    <>
                      <Check className="h-4 w-4 text-sun-teal" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-sun-muted" />
                      Copy note
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-sm font-semibold text-sun-muted hover:text-sun-ink transition-colors cursor-pointer px-2 py-2"
                >
                  Write another
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
