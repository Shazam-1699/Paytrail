import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Pencil, Plus, Trash2, Users } from 'lucide-react';

import { api } from '../lib/api';
import { useResource } from '../hooks/useResource';
import { formatMoney, initialsOf } from '../lib/format';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Dialog, ConfirmDialog } from '../components/ui/Dialog.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/States.jsx';
import { useToast } from '../components/ui/Toast.jsx';

const emptyForm = { name: '', email: '', company: '' };

function ClientDialog({ open, onOpenChange, client, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(client ?? emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = { name: form.name, email: form.email, company: form.company };
      if (client) {
        await api.updateClient(client._id, payload);
      } else {
        await api.createClient(payload);
      }
      toast.success(client ? 'Client updated' : 'Client added');
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      if (!Object.keys(err.fieldErrors ?? {}).length) toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={client ? 'Edit client' : 'Add a client'}
      description="Clients are who your invoices get billed to."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button form="client-form" type="submit" loading={saving}>
            {client ? 'Save changes' : 'Add client'}
          </Button>
        </>
      }
    >
      <form id="client-form" onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" error={errors.name}>
          {({ id, invalid }) => (
            <Input
              id={id}
              invalid={invalid}
              placeholder="Nadia Osei"
              value={form.name}
              onChange={update('name')}
              required
            />
          )}
        </Field>
        <Field label="Email" error={errors.email} hint="Stripe pre-fills this at checkout.">
          {({ id, invalid }) => (
            <Input
              id={id}
              invalid={invalid}
              type="email"
              placeholder="nadia@brightfold.co"
              value={form.email}
              onChange={update('email')}
              required
            />
          )}
        </Field>
        <Field label="Company" error={errors.company}>
          {({ id, invalid }) => (
            <Input
              id={id}
              invalid={invalid}
              placeholder="Brightfold Studio"
              value={form.company}
              onChange={update('company')}
            />
          )}
        </Field>
      </form>
    </Dialog>
  );
}

export default function Clients() {
  const toast = useToast();
  const { data, error, loading, reload } = useResource(useCallback(() => api.listClients(), []));

  const [editing, setEditing] = useState(null); // client object, or 'new'
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const clients = data?.clients ?? [];

  async function remove() {
    setDeleting(true);
    try {
      await api.deleteClient(pendingDelete._id);
      toast.success('Client deleted');
      setPendingDelete(null);
      reload({ quiet: true });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-950">Clients</h1>
          <p className="mt-1 text-sm text-ink-500">The people and companies you invoice.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" />
          Add client
        </Button>
      </header>

      {loading ? (
        <Card>
          <TableSkeleton rows={3} />
        </Card>
      ) : error ? (
        <Card>
          <ErrorState message={error.message} onRetry={() => reload()} />
        </Card>
      ) : clients.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="No clients yet"
            description="Add your first client, then create an invoice for them."
            action={
              <Button onClick={() => setEditing('new')}>
                <Plus className="h-4 w-4" />
                Add client
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((client, index) => (
            <motion.div
              key={client._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.05, 0.3), duration: 0.3 }}
            >
              <Card className="flex h-full flex-col p-5 transition-[transform,box-shadow] duration-150 hover:-translate-y-1 hover:shadow-lift">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink-900 text-sm font-semibold text-white">
                    {initialsOf(client.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink-900">{client.name}</p>
                    {client.company && (
                      <p className="truncate text-sm text-ink-500">{client.company}</p>
                    )}
                  </div>
                </div>

                <a
                  href={`mailto:${client.email}`}
                  className="mt-3 inline-flex items-center gap-1.5 truncate text-sm text-ink-500 hover:text-coral-600"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  {client.email}
                </a>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink-100 pt-4 text-sm">
                  <div>
                    <dt className="text-xs text-ink-500">Invoices</dt>
                    <dd className="font-medium text-ink-900 tabular-nums">{client.invoiceCount}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-ink-500">Paid</dt>
                    <dd className="font-medium text-teal-600 tabular-nums">
                      {formatMoney(client.totalPaid)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex gap-2">
                  <Button
                    as={Link}
                    to={`/app/invoices/new?client=${client._id}`}
                    variant="outline"
                    size="sm"
                    className="flex-1"
                  >
                    New invoice
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditing(client)}
                    aria-label={`Edit ${client.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setPendingDelete(client)}
                    aria-label={`Delete ${client.name}`}
                    className="hover:bg-coral-50 hover:text-coral-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {editing && (
        <ClientDialog
          // Remounting per client keeps the form state simple and correct.
          key={editing === 'new' ? 'new' : editing._id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          client={editing === 'new' ? null : editing}
          onSaved={() => reload({ quiet: true })}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={`Delete ${pendingDelete?.name ?? 'client'}?`}
        description="Clients with invoices cannot be deleted — remove their invoices first."
        onConfirm={remove}
        loading={deleting}
      />
    </div>
  );
}
