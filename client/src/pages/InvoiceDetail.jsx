import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  PartyPopper,
  Pencil,
  Trash2,
} from 'lucide-react';

import { api } from '../lib/api';
import { useResource, usePollWhileVisible } from '../hooks/useResource';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatMoney } from '../lib/format';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardBody, CardHeader } from '../components/ui/Card.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import { ConfirmDialog } from '../components/ui/Dialog.jsx';
import { ErrorState, PageLoader } from '../components/ui/States.jsx';
import { UpgradeDialog } from '../components/invoices/UpgradeDialog.jsx';
import { useToast } from '../components/ui/Toast.jsx';

function PaymentLinkPanel({ invoice, onCreate, creating }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(invoice.checkoutUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Could not copy — select the link and copy it manually.');
    }
  }

  if (invoice.status === 'paid') {
    return (
      <div className="flex items-start gap-3 rounded-card border border-teal-200 bg-teal-50 p-4">
        <PartyPopper className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
        <div>
          <p className="text-sm font-semibold text-teal-900">Paid in full</p>
          <p className="mt-0.5 text-sm text-teal-800">
            Stripe confirmed this payment on {formatDate(invoice.paidAt)}. The status updated
            automatically from the webhook.
          </p>
        </div>
      </div>
    );
  }

  if (!invoice.checkoutUrl) {
    return (
      <div className="rounded-card border border-ink-100 bg-white p-5">
        <h3 className="font-display text-base font-semibold text-ink-900">Ready to get paid?</h3>
        <p className="mt-1 text-sm text-ink-500">
          Generate a Stripe Checkout link for {formatMoney(invoice.total)} and send it to your
          client. This invoice flips to paid on its own once they pay.
        </p>
        <Button className="mt-4" onClick={onCreate} loading={creating}>
          <Link2 className="h-4 w-4" />
          Create payment link
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-card border border-coral-200 bg-coral-50 p-5">
      <h3 className="font-display text-base font-semibold text-coral-900">Payment link is live</h3>
      <p className="mt-1 text-sm text-coral-800">
        Send this to your client. This page updates itself the moment Stripe confirms payment.
      </p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-coral-200 bg-white px-3 py-2 font-mono text-xs text-ink-600">
          {invoice.checkoutUrl}
        </code>
        <div className="flex gap-2">
          <Button variant="outline" onClick={copy}>
            {copied ? <Check className="h-4 w-4 text-teal-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button
            as="a"
            href={invoice.checkoutUrl}
            target="_blank"
            rel="noreferrer"
            variant="secondary"
          >
            <ExternalLink className="h-4 w-4" />
            Open
          </Button>
        </div>
      </div>

      <p className="mt-3 text-xs text-coral-700">
        Test mode: pay with card <span className="font-mono">4242 4242 4242 4242</span>, any future
        expiry, any CVC.
      </p>
    </div>
  );
}

/** Money Stripe collected that did not match the total, so did not settle it. */
function UnmatchedPayments({ payments }) {
  if (!payments?.length) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-card border border-coral-200 bg-coral-50 p-4"
    >
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-coral-700" />
      <div className="text-sm text-coral-800">
        <p className="font-semibold text-coral-900">Payment received that does not match this invoice</p>
        <ul className="mt-1">
          {payments.map((payment) => (
            <li key={payment.sessionId}>
              {formatMoney(payment.amount, payment.currency)} on {formatDate(payment.receivedAt)}
            </li>
          ))}
        </ul>
        <p className="mt-1">
          It was not counted towards the total. Refund it in Stripe, or agree the difference with
          your client.
        </p>
      </div>
    </div>
  );
}

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { refresh } = useAuth();

  const { data, error, loading, reload } = useResource(
    useCallback(() => api.getInvoice(id), [id]),
  );

  const [creatingLink, setCreatingLink] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [upgradeMessage, setUpgradeMessage] = useState(null);
  const [justPaid, setJustPaid] = useState(false);

  const invoice = data?.invoice;
  const previousStatus = useRef(null);

  // Notice the webhook-driven flip to paid without a manual refresh.
  usePollWhileVisible(() => reload({ quiet: true }), {
    enabled: invoice?.status === 'sent',
    intervalMs: 5000,
  });

  useEffect(() => {
    if (!invoice) return;
    if (previousStatus.current === 'sent' && invoice.status === 'paid') {
      setJustPaid(true);
      toast.success('Payment received', { description: `${invoice.number} is now marked paid.` });
      refresh();
    }
    previousStatus.current = invoice.status;
  }, [invoice, toast, refresh]);

  async function createLink() {
    setCreatingLink(true);
    try {
      const { url } = await api.createInvoiceCheckout(id);
      await reload({ quiet: true });
      await refresh();
      window.open(url, '_blank', 'noopener');
      toast.success('Payment link created');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreatingLink(false);
    }
  }

  async function downloadPdf() {
    setDownloading(true);
    try {
      const blob = await api.invoicePdf(id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${invoice.number}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err.isPlanLimit) {
        setUpgradeMessage('PDF export is part of the Pro plan.');
      } else {
        toast.error(err.message);
      }
    } finally {
      setDownloading(false);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await api.deleteInvoice(id);
      await refresh();
      toast.success('Invoice deleted');
      navigate('/app/invoices');
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
    }
  }

  if (loading) return <PageLoader label="Loading invoice" />;
  if (error) {
    return (
      <Card>
        <ErrorState message={error.message} onRetry={() => reload()} />
      </Card>
    );
  }

  const client = invoice.clientId;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button as={Link} to="/app/invoices" variant="ghost" size="sm" className="-ml-2">
        <ArrowLeft className="h-4 w-4" />
        All invoices
      </Button>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-ink-950">{invoice.number}</h1>
            <motion.span
              key={invoice.status}
              initial={justPaid ? { scale: 0.8, opacity: 0 } : false}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            >
              <StatusBadge status={invoice.status} />
            </motion.span>
          </div>
          <p className="mt-1 text-sm text-ink-500">
            Created {formatDate(invoice.createdAt)}
            {invoice.dueDate ? ` · Due ${formatDate(invoice.dueDate)}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={downloadPdf} loading={downloading}>
            <Download className="h-4 w-4" />
            PDF
          </Button>
          {invoice.status !== 'paid' && (
            <Button as={Link} to={`/app/invoices/${invoice._id}/edit`} variant="outline">
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          )}
          <Button variant="danger" size="icon" onClick={() => setConfirmDelete(true)} aria-label="Delete invoice">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <UnmatchedPayments payments={invoice.unmatchedPayments} />

      <AnimatePresence>
        <motion.div
          key={invoice.status === 'paid' ? 'paid' : invoice.checkoutUrl ? 'link' : 'none'}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <PaymentLinkPanel invoice={invoice} onCreate={createLink} creating={creatingLink} />
        </motion.div>
      </AnimatePresence>

      <Card>
        <CardHeader
          title="Billed to"
          description={client?.company || client?.email}
          action={
            <span className="text-right">
              <span className="block text-xs text-ink-500">Total</span>
              <span className="font-display text-xl font-bold text-ink-950 tabular-nums">
                {formatMoney(invoice.total)}
              </span>
            </span>
          }
        />
        <CardBody>
          <p className="text-sm font-medium text-ink-900">{client?.name}</p>
          <p className="text-sm text-ink-500">{client?.email}</p>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-md text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-left text-xs tracking-wide text-ink-500 uppercase">
                  <th className="pb-2 font-semibold">Description</th>
                  <th className="pb-2 text-right font-semibold">Qty</th>
                  <th className="pb-2 text-right font-semibold">Rate</th>
                  <th className="pb-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {invoice.lineItems.map((item, index) => (
                  <tr key={index}>
                    <td className="py-3 pr-4 text-ink-800">{item.description}</td>
                    <td className="py-3 text-right text-ink-600 tabular-nums">{item.quantity}</td>
                    <td className="py-3 text-right text-ink-600 tabular-nums">
                      {formatMoney(item.unitPrice)}
                    </td>
                    <td className="py-3 text-right font-medium text-ink-900 tabular-nums">
                      {formatMoney(item.quantity * item.unitPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} className="pt-3 text-right text-sm font-medium text-ink-600">
                    Total
                  </td>
                  <td className="pt-3 text-right font-display text-base font-bold text-ink-950 tabular-nums">
                    {formatMoney(invoice.total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {invoice.notes && (
            <div className="mt-6 rounded-lg bg-ink-50 px-4 py-3">
              <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">Notes</p>
              <p className="mt-1 text-sm text-ink-700">{invoice.notes}</p>
            </div>
          )}
        </CardBody>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${invoice.number}?`}
        description="This removes the invoice from PayTrail. Any payment link already sent will stop working."
        onConfirm={remove}
        loading={deleting}
      />

      <UpgradeDialog
        open={Boolean(upgradeMessage)}
        onOpenChange={() => setUpgradeMessage(null)}
        message={upgradeMessage}
      />
    </div>
  );
}
