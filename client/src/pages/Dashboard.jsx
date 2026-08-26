import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Banknote, Clock3, FileText, Plus, Users } from 'lucide-react';

import { api } from '../lib/api';
import { useResource } from '../hooks/useResource';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatMoney } from '../lib/format';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { StatusBadge } from '../components/ui/Badge.jsx';
import { EmptyState, ErrorState, Skeleton, TableSkeleton } from '../components/ui/States.jsx';

function StatCard({ label, value, hint, icon: Icon, accent, loading, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      <Card className="p-5">
        <div className="flex items-start justify-between">
          <p className="text-sm font-medium text-ink-500">{label}</p>
          <span className={`grid h-8 w-8 place-items-center rounded-lg ${accent}`}>
            <Icon className="h-4 w-4" />
          </span>
        </div>
        {loading ? (
          <Skeleton className="mt-3 h-8 w-28" />
        ) : (
          <p className="mt-2 font-display text-2xl font-bold tracking-tight text-ink-950 tabular-nums">
            {value}
          </p>
        )}
        {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
      </Card>
    </motion.div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();

  const summaryResource = useResource(useCallback(() => api.summary(), []));
  const invoicesResource = useResource(useCallback(() => api.listInvoices(), []));

  const summary = summaryResource.data?.summary;
  const recentInvoices = (invoicesResource.data?.invoices ?? []).slice(0, 5);
  const firstName = (user?.name || '').split(' ')[0];

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink-950">
            {firstName ? `Welcome back, ${firstName}` : 'Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            Here is where your money stands right now.
          </p>
        </div>
        <Button as={Link} to="/app/invoices/new">
          <Plus className="h-4 w-4" />
          New invoice
        </Button>
      </header>

      {summaryResource.error ? (
        <Card>
          <ErrorState
            message={summaryResource.error.message}
            onRetry={() => summaryResource.reload()}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            index={0}
            label="Collected"
            value={formatMoney(summary?.collected)}
            hint={`${summary?.paidCount ?? 0} invoices paid`}
            icon={Banknote}
            accent="bg-teal-50 text-teal-600"
            loading={summaryResource.loading}
          />
          <StatCard
            index={1}
            label="Outstanding"
            value={formatMoney(summary?.outstanding)}
            hint="Sent and awaiting payment"
            icon={Clock3}
            accent="bg-coral-50 text-coral-600"
            loading={summaryResource.loading}
          />
          <StatCard
            index={2}
            label="Invoices"
            value={summary?.invoiceCount ?? 0}
            hint={`${formatMoney(summary?.drafted)} still in draft`}
            icon={FileText}
            accent="bg-ink-100 text-ink-600"
            loading={summaryResource.loading}
          />
          <StatCard
            index={3}
            label="Clients"
            value={summary?.clientCount ?? 0}
            hint="People you bill"
            icon={Users}
            accent="bg-ink-100 text-ink-600"
            loading={summaryResource.loading}
          />
        </div>
      )}

      <Card className="overflow-hidden">
        <CardHeader
          title="Recent invoices"
          description="Your five most recently created invoices."
          action={
            <Button as={Link} to="/app/invoices" variant="ghost" size="sm">
              View all
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          }
        />

        {invoicesResource.loading ? (
          <TableSkeleton rows={3} />
        ) : recentInvoices.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No invoices yet"
            description="Create your first invoice and send a Stripe payment link in a couple of clicks."
            action={
              <Button as={Link} to="/app/invoices/new">
                <Plus className="h-4 w-4" />
                New invoice
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-ink-100 border-t border-ink-100">
            {recentInvoices.map((invoice) => (
              <li key={invoice._id}>
                <Link
                  to={`/app/invoices/${invoice._id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-ink-50"
                >
                  <span className="font-mono text-xs text-ink-500">{invoice.number}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink-900">
                    {invoice.clientId?.name ?? 'Unknown client'}
                  </span>
                  <StatusBadge status={invoice.status} />
                  <span className="w-24 text-right text-sm font-semibold text-ink-900 tabular-nums">
                    {formatMoney(invoice.total)}
                  </span>
                  <span className="hidden w-24 text-right text-xs text-ink-400 sm:block">
                    {formatDate(invoice.createdAt)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
