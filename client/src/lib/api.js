const API_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'paytrail.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  /** The server uses 402 for anything gated behind the Pro plan. */
  get isPlanLimit() {
    return this.status === 402;
  }

  /** Field-level messages keyed by field name, for inline form errors. */
  get fieldErrors() {
    if (!Array.isArray(this.details)) return {};
    return Object.fromEntries(this.details.map((d) => [d.field, d.message]));
  }
}

async function request(method, path, { body, signal, raw = false } = {}) {
  const token = tokenStore.get();

  const res = await fetch(`${API_URL}${path}`, {
    method,
    signal,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (raw) {
    if (!res.ok) throw new ApiError(res.status, 'Download failed');
    return res.blob();
  }

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(
      res.status,
      payload?.error?.message || `Request failed (${res.status})`,
      payload?.error?.details,
    );
  }

  return payload;
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  delete: (path, options) => request('DELETE', path, options),

  // Auth
  register: (body) => request('POST', '/auth/register', { body }),
  login: (body) => request('POST', '/auth/login', { body }),
  me: () => request('GET', '/auth/me'),

  // Clients
  listClients: () => request('GET', '/clients'),
  createClient: (body) => request('POST', '/clients', { body }),
  updateClient: (id, body) => request('PUT', `/clients/${id}`, { body }),
  deleteClient: (id) => request('DELETE', `/clients/${id}`),

  // Invoices
  listInvoices: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, value]) => Boolean(value)),
    ).toString();
    return request('GET', `/invoices${query ? `?${query}` : ''}`);
  },
  getInvoice: (id) => request('GET', `/invoices/${id}`),
  createInvoice: (body) => request('POST', '/invoices', { body }),
  updateInvoice: (id, body) => request('PUT', `/invoices/${id}`, { body }),
  deleteInvoice: (id) => request('DELETE', `/invoices/${id}`),
  createInvoiceCheckout: (id) => request('POST', `/invoices/${id}/checkout`),
  summary: () => request('GET', '/invoices/summary'),
  invoicePdf: (id) => request('GET', `/invoices/${id}/pdf`, { raw: true }),

  // Billing
  upgrade: () => request('POST', '/billing/upgrade'),
  billingPortal: () => request('POST', '/billing/portal'),
};
