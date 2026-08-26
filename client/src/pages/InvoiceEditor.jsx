import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Users } from 'lucide-react';

import { api } from '../lib/api';
import { useResource } from '../hooks/useResource';
import { useAuth } from '../context/AuthContext.jsx';
import { formatMoney, toAmountInput, toCents } from '../lib/format';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { Field, Input, MoneyInput, Textarea } from '../components/ui/Field.jsx';
import { Select } from '../components/ui/Select.jsx';
import { EmptyState, PageLoader } from '../components/ui/States.jsx';
import { UpgradeDialog } from '../components/invoices/UpgradeDialog.jsx';
import { useToast } from '../components/ui/Toast.jsx';

const emptyLine = () => ({ key: crypto.randomUUID(), description: '', quantity: '1', amount: '' });

export default function InvoiceEditor() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { refresh } = useAuth();

  const clientsResource = useResource(useCallback(() => api.listClients(), []));
  const invoiceResource = useResource(
    useCallback(() => (isEditing ? api.getInvoice(id) : Promise.resolve(null)), [id, isEditing]),
  );

  // "New invoice" links from a client card arrive with that client preselected.
  const [clientId, setClientId] = useState(() => (isEditing ? '' : searchParams.get('client') || ''));
  const [lines, setLines] = useState([emptyLine()]);
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [limitDetails, setLimitDetails] = useState(null);

  // Populate the form once the invoice being edited arrives.
  useEffect(() => {
    const invoice = invoiceResource.data?.invoice;
    if (!invoice) return;
    setClientId(invoice.clientId?._id ?? invoice.clientId ?? '');
    setNotes(invoice.notes ?? '');
    setDueDate(invoice.dueDate ? invoice.dueDate.slice(0, 10) : '');
    setLines(
      invoice.lineItems.map((item) => ({
        key: crypto.randomUUID(),
        description: item.description,
        quantity: String(item.quantity),
        amount: toAmountInput(item.unitPrice),
      })),
    );
  }, [invoiceResource.data]);

  const clients = clientsResource.data?.clients ?? [];
  const total = lines.reduce(
    (sum, line) => sum + (Number(line.quantity) || 0) * toCents(line.amount),
    0,
  );

  const updateLine = (key, field, value) =>
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, [field]: value } : line)),
    );

  const removeLine = (key) =>
    setLines((current) => (current.length === 1 ? current : current.filter((l) => l.key !== key)));

  async function submit(event) {
    event.preventDefault();

    const nextErrors = {};
    if (!clientId) nextErrors.clientId = 'Pick a client for this invoice';
    if (lines.some((line) => !line.description.trim())) {
      nextErrors.lineItems = 'Every line item needs a description';
    }
    if (total <= 0) nextErrors.lineItems = 'The invoice total has to be more than zero';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const payload = {
      clientId,
      notes,
      dueDate: dueDate || null,
      lineItems: lines.map((line) => ({
        description: line.description.trim(),
        quantity: Number(line.quantity) || 1,
        unitPrice: toCents(line.amount),
      })),
    };

    setSaving(true);
    try {
      const result = isEditing
        ? await api.updateInvoice(id, payload)
        : await api.createInvoice(payload);
      await refresh();
      toast.success(isEditing ? 'Invoice updated' : 'Invoice created');
      navigate(`/app/invoices/${result.invoice._id}`);
    } catch (err) {
      if (err.isPlanLimit) {
        setLimitDetails(err);
      } else {
        setErrors(err.fieldErrors ?? {});
        toast.error(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  if (clientsResource.loading || (isEditing && invoiceResource.loading)) {
    return <PageLoader label="Loading invoice" />;
  }

  if (clients.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Users}
          title="Add a client first"
          description="An invoice needs someone to bill. Create a client and come straight back."
          action={
            <Button as={Link} to="/app/clients">
              <Plus className="h-4 w-4" />
              Add a client
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Button
          as={Link}
          to={isEditing ? `/app/invoices/${id}` : '/app/invoices'}
          variant="ghost"
          size="sm"
          className="-ml-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-950">
          {isEditing ? 'Edit invoice' : 'New invoice'}
        </h1>
      </div>

      <form onSubmit={submit} className="space-y-6" noValidate>
        <Card>
          <CardHeader title="Details" description="Who is this invoice for?" />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label="Client" error={errors.clientId}>
              {({ id: fieldId, invalid }) => (
                <Select
                  id={fieldId}
                  invalid={invalid}
                  value={clientId}
                  onValueChange={setClientId}
                  placeholder="Choose a client"
                  options={clients.map((client) => ({
                    value: client._id,
                    label: client.company ? `${client.name} — ${client.company}` : client.name,
                  }))}
                />
              )}
            </Field>

            <Field label="Due date" hint="Optional, shown on the PDF.">
              {({ id: fieldId }) => (
                <Input
                  id={fieldId}
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
              )}
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Line items"
            description="Quantity times rate, totalled automatically."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLines((current) => [...current, emptyLine()])}
              >
                <Plus className="h-4 w-4" />
                Add line
              </Button>
            }
          />
          <CardBody className="space-y-3">
            {lines.map((line, index) => (
              <div
                key={line.key}
                className="grid grid-cols-[1fr_auto] gap-3 rounded-lg border border-ink-100 p-3 sm:grid-cols-[1fr_5rem_8rem_2.25rem] sm:items-end sm:border-0 sm:p-0"
              >
                <Field label={index === 0 ? 'Description' : undefined} className="col-span-2 sm:col-span-1">
                  {({ id: fieldId }) => (
                    <Input
                      id={fieldId}
                      placeholder="Landing page design"
                      value={line.description}
                      onChange={(event) => updateLine(line.key, 'description', event.target.value)}
                    />
                  )}
                </Field>

                <Field label={index === 0 ? 'Qty' : undefined}>
                  {({ id: fieldId }) => (
                    <Input
                      id={fieldId}
                      type="number"
                      min="1"
                      className="text-right tabular-nums"
                      value={line.quantity}
                      onChange={(event) => updateLine(line.key, 'quantity', event.target.value)}
                    />
                  )}
                </Field>

                <Field label={index === 0 ? 'Rate' : undefined}>
                  {({ id: fieldId }) => (
                    <MoneyInput
                      id={fieldId}
                      placeholder="0.00"
                      value={line.amount}
                      onChange={(event) => updateLine(line.key, 'amount', event.target.value)}
                    />
                  )}
                </Field>

                <button
                  type="button"
                  onClick={() => removeLine(line.key)}
                  disabled={lines.length === 1}
                  aria-label={`Remove line ${index + 1}`}
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-ink-400 transition-colors hover:bg-coral-50 hover:text-coral-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            {errors.lineItems && (
              <p role="alert" className="text-xs font-medium text-coral-600">
                {errors.lineItems}
              </p>
            )}

            <div className="flex items-center justify-between border-t border-ink-100 pt-4">
              <span className="text-sm font-medium text-ink-600">Total</span>
              <span className="font-display text-xl font-bold text-ink-950 tabular-nums">
                {formatMoney(total)}
              </span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Notes" description="Optional message shown on the invoice." />
          <CardBody>
            <Textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Payment due within 14 days. Thanks!"
              maxLength={500}
            />
          </CardBody>
        </Card>

        <div className="flex justify-end gap-2">
          <Button as={Link} to={isEditing ? `/app/invoices/${id}` : '/app/invoices'} variant="outline">
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isEditing ? 'Save changes' : 'Create invoice'}
          </Button>
        </div>
      </form>

      <UpgradeDialog
        open={Boolean(limitDetails)}
        onOpenChange={() => setLimitDetails(null)}
        message={limitDetails?.message}
      />
    </div>
  );
}
