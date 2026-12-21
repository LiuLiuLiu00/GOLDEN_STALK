import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface OrderLookupFormProps {
  orderNumber: string;
  initialEmail?: string;
  submitLabel?: string;
  onCancel?: () => void;
  onSubmit: (email: string) => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const OrderLookupForm: React.FC<OrderLookupFormProps> = ({
  orderNumber,
  initialEmail = '',
  submitLabel = 'View order',
  onCancel,
  onSubmit,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState('');

  useEffect(() => {
    setEmail(initialEmail);
    setError('');
  }, [initialEmail]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Enter the email you used at checkout.');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    onSubmit(trimmed);
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-2">
        <Label htmlFor="order-lookup-number">Order number</Label>
        <Input
          id="order-lookup-number"
          value={orderNumber}
          readOnly
          aria-readonly="true"
          className="tnum bg-muted/60 text-foreground"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="order-lookup-email">
          Email <span aria-hidden="true" className="text-destructive">*</span>
        </Label>
        <Input
          id="order-lookup-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'order-lookup-email-error' : undefined}
        />
        {error ? (
          <p
            id="order-lookup-email-error"
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="lg" className="w-full sm:w-auto">
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
};

export default OrderLookupForm;
