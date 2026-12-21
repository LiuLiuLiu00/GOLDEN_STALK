import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, type SubmitHandler } from 'react-hook-form';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  PenLine,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { submitContactMessage } from '@client/src/api/contact';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { getOrCreateVisitorId, trackEvent } from '@client/src/lib/analytics';
import {
  CONTACT_EMAIL,
  CONTACT_TOPICS,
  CONTACT_TOPIC_LABELS,
  type ContactMessageRequest,
  type ContactTopic,
} from '@shared/api.interface';
import {
  CONTACT_DEFAULT_VALUES,
  contactSchema,
  type ContactFormInput,
  type ContactFormOutput,
} from './contact-schema';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

const NAME_MAX_LENGTH = 120;
const EMAIL_MAX_LENGTH = 200;
const MESSAGE_MAX_LENGTH = 2000;

interface SentMessage {
  name: string;
  email: string;
}

const ContactForm: React.FC = () => {
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<SentMessage | null>(null);

  const form = useForm<ContactFormInput, unknown, ContactFormOutput>({
    resolver: zodResolver(contactSchema),
    defaultValues: CONTACT_DEFAULT_VALUES,
    mode: 'onTouched',
  });

  const messageValue = useWatch({ control: form.control, name: 'message' });
  const messageLength: number = typeof messageValue === 'string' ? messageValue.length : 0;

  const onSubmit: SubmitHandler<ContactFormOutput> = async (data) => {
    if (submitting) return;
    setSubmitting(true);
    setErrorMessage(null);

    const topic: ContactTopic = data.topic;
    const name: string = data.name.trim();
    const email: string = data.email.trim().toLowerCase();
    const message: string = data.message.trim();

    const request: ContactMessageRequest = {
      name,
      email,
      topic,
      message,
      pagePath: '/contact',
      visitorId: getOrCreateVisitorId(),
    };

    try {
      await submitContactMessage(request);
      void trackEvent('contact_submit', {
        pagePath: '/contact',
        pageTitle: 'Contact',
        metadata: { topic },
      });
      toast.success('Message sent — thank you.');
      setSentMessage({ name, email });
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'We could not send your message. Please try again or email us directly.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendAnother = (): void => {
    setSentMessage(null);
    setErrorMessage(null);
    form.reset(CONTACT_DEFAULT_VALUES);
  };

  return (
    <section className="min-w-0" aria-labelledby="contact-form-title">
      <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
        <span className="h-px w-6 bg-wheat" aria-hidden="true" />
        Letter to the atelier
      </p>
      <h2
        id="contact-form-title"
        className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl"
      >
        Send a message
      </h2>

      <div className="mt-6 overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="straw-rule" aria-hidden="true" />
        <div className="paper-grain p-5 sm:p-6 lg:p-8">
          {sentMessage ? (
            <div role="status" aria-live="polite" className="fade-in">
              <span
                className="inline-flex size-11 items-center justify-center rounded-full border border-success/30 bg-success/10 text-success"
                aria-hidden="true"
              >
                <CheckCircle2 className="size-5" />
              </span>
              <h3 className="font-display mt-5 text-3xl font-medium leading-tight text-foreground">
                Message received.
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Thank you, {sentMessage.name}. We will reply to{' '}
                <span className="break-all text-foreground">{sentMessage.email}</span> within
                two business days.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Need to reach us sooner? Write directly to{' '}
                <UniversalLink
                  to={`mailto:${CONTACT_EMAIL}`}
                  className="break-all font-medium text-primary underline-offset-4 hover:text-foreground hover:underline"
                >
                  {CONTACT_EMAIL}
                </UniversalLink>
                .
              </p>
              <div className="straw-rule my-6" aria-hidden="true" />
              <Button type="button" variant="outline" size="lg" onClick={handleSendAnother}>
                <PenLine className="size-4" aria-hidden="true" />
                Send another message
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form
                noValidate
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-5"
                aria-label="Contact form"
              >
                {errorMessage ? (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertTitle>Your message was not sent</AlertTitle>
                    <AlertDescription>{errorMessage}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Name{' '}
                          <span aria-hidden="true" className="text-destructive">
                            *
                          </span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            autoComplete="name"
                            placeholder="Your name"
                            maxLength={NAME_MAX_LENGTH}
                            disabled={submitting}
                            className="bg-background"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Email{' '}
                          <span aria-hidden="true" className="text-destructive">
                            *
                          </span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            placeholder="you@example.com"
                            maxLength={EMAIL_MAX_LENGTH}
                            disabled={submitting}
                            className="bg-background"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="topic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Topic{' '}
                        <span aria-hidden="true" className="text-destructive">
                          *
                        </span>
                      </FormLabel>
                      <Select
                        value={field.value ?? 'general'}
                        onValueChange={field.onChange}
                        disabled={submitting}
                      >
                        <FormControl>
                          <SelectTrigger
                            ref={field.ref}
                            onBlur={field.onBlur}
                            className="w-full bg-background"
                          >
                            <SelectValue placeholder="Choose a topic" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CONTACT_TOPICS.map((topic: ContactTopic) => (
                            <SelectItem key={topic} value={topic}>
                              {CONTACT_TOPIC_LABELS[topic]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-baseline justify-between gap-3">
                        <FormLabel>
                          Message{' '}
                          <span aria-hidden="true" className="text-destructive">
                            *
                          </span>
                        </FormLabel>
                        <span
                          className="tnum text-[11px] text-muted-foreground"
                          aria-hidden="true"
                        >
                          {messageLength}/{MESSAGE_MAX_LENGTH}
                        </span>
                      </div>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={7}
                          maxLength={MESSAGE_MAX_LENGTH}
                          disabled={submitting}
                          placeholder="Tell us about the work you have in mind, the room it will hang in, or the order you are asking about."
                          className="min-h-[168px] resize-y bg-background text-[15px] leading-relaxed"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[12px] leading-relaxed text-muted-foreground">
                    Fields marked{' '}
                    <span aria-hidden="true" className="text-destructive">
                      *
                    </span>{' '}
                    are required. We only use your details to reply to this enquiry.
                  </p>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={submitting}
                    className="w-full shrink-0 sm:w-auto"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        Sending…
                      </>
                    ) : (
                      <>
                        <Send className="size-4" aria-hidden="true" />
                        Send message
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </div>
      </div>
    </section>
  );
};

export default ContactForm;
