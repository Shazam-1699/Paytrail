import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, Plus, Search } from 'lucide-react';

import { api } from '../lib/api';
import { useResource } from '../hooks/useResource';
import { formatDate, formatMoney } from '../lib/format';
import { cn } from '../lib/cn';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import { Input } from '../components/ui/Field.jsx';
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/States.jsx';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'sent', label: 'Awaiting payment' },
  { value: 'paid', label: 'Paid' },
];

export default function Invoices() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');

  const { data, error, loading, reload } = useResource(
    useCallback(() => api.listInvoices({ status }), [status]),
  );

  const invoices = (data?.invoices ?? []).filter((invoice) => {
    if (!search.trim()) return true;
    const haystack = `${invoice.number} ${invoice.clientId?.name ?? ''} ${
      invoice.clientId?.company ?? ''
    }`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-950">Invoices</h1>
          <p className="mt-1 text-sm text-ink-500">
            Create an invoice, then send its Stripe payment link.
          </p>
        </div>
        <Button as={Link} to="/app/invoices/new">
          <Plus className="h-4 w-4" />
          New invoice
        </Button>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter invoices by status"
          className="inline-flex rounded-lg border border-ink-200 bg-white p-1"
        >
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              role="tab"
              aria-selected={status === filter.value}
              onClick={() => setStatus(filter.value)}
              className={cn(
                'cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150',
                status === filter.value
                  ? 'bg-ink-900 text-white'
                  : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900',
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <Input
            className="pl-9"
            placeholder="Search invoice or client"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search invoices"
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <ErrorState message={error.message} onRetry={() => reload()} />
        ) : invoices.length === 0 ? (
          <EmptyState
            icon={FileText}
            title={search || status ? 'Nothing matches that' : 'No invoices yet'}
            description={
              search || status
                ? 'Try a different filter or search term.'
                : 'Your invoices will show up here once you create one.'
            }
            action={
              !search &&
              !status && (
                <Button as={Link} to="/app/invoices/new">
                  <Plus className="h-4 w-4" />
                  Create your first invoice
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden grid-cols-[7rem_1fr_11rem_8rem_7rem] gap-4 border-b border-ink-100 px-5 py-3 text-xs font-semibold tracking-wide text-ink-500 uppercase md:grid">
              <span>Number</span>
              <span>Client</span>
              <span>Status</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Created</span>
            </div>

            <ul className="divide-y divide-ink-100">
              {invoices.map((invoice, index) => (
                <motion.li
                  key={invoice._id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.2), duration: 0.25 }}
                >
                  <Link
                    to={`/app/invoices/${invoice._id}`}
                    className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-ink-50 md:grid-cols-[7rem_1fr_11rem_8rem_7rem] md:items-center"
                  >
                    <span className="font-mono text-xs text-ink-500">{invoice.number}</span>

                    <span className="col-start-1 min-w-0 md:col-auto">
                      <span className="block truncate text-sm font-medium text-ink-900">
                        {invoice.clientId?.name ?? 'Unknown client'}
                      </span>
                      {invoice.clientId?.company && (
                        <span className="block truncate text-xs text-ink-500">
                          {invoice.clientId.company}
                        </span>
                      )}
                    </span>

                    <span className="row-start-1 justify-self-end md:row-auto md:justify-self-start">
                      <StatusBadge status={invoice.status} />
                    </span>

                    <span className="text-right text-sm font-semibold text-ink-900 tabular-nums">
                      {formatMoney(invoice.total)}
                    </span>

                    <span className="hidden text-right text-xs text-ink-400 md:block">
                      {formatDate(invoice.createdAt)}
                    </span>
                  </Link>
                </motion.li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}
