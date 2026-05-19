const API_ROOT = import.meta.env.VITE_API_URL ?? 'http://localhost:8080';
const BASE = `${API_ROOT}/api/sessions`;
const RECEIPT_BASE = `${API_ROOT}/api/receipt`;

export interface SearchResult {
  query: string;
  title: string;
  imageUrl: string;
  link: string;
}

export interface Item {
  name: string;
  price: number;
  taxable: boolean;
  owners: string[];
  ownerShares?: Record<string, number>; // custom split ratios, values sum to 1
}

export interface ParseResult {
  items: Item[];
  tax: number;
}

export interface Session {
  id: string;
  people: string[];
  items: Item[];
  tax: number;
}

export async function parseReceipt(file: File): Promise<ParseResult> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${RECEIPT_BASE}/parse`, { method: 'POST', body: form });
  return res.json();
}

export async function searchBatch(queries: string[]): Promise<SearchResult[]> {
  const res = await fetch(`${RECEIPT_BASE}/search/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(queries),
  });
  return res.json();
}

function normalizeSession(s: Session): Session {
  return { ...s, items: s.items ?? [], people: s.people ?? [] };
}

async function sessionFetch(res: Response): Promise<Session> {
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return normalizeSession(await res.json());
}

export async function createSession(people: string[]): Promise<Session> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(people),
  });
  return sessionFetch(res);
}

export async function getSession(id: string): Promise<Session> {
  const res = await fetch(`${BASE}/${id}`);
  return sessionFetch(res);
}

export async function addItem(id: string, item: Item): Promise<Session> {
  const res = await fetch(`${BASE}/${id}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  return sessionFetch(res);
}

export async function addItemsBulk(id: string, items: Item[]): Promise<Session> {
  const res = await fetch(`${BASE}/${id}/items/bulk`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(items),
  });
  return sessionFetch(res);
}

export async function deleteItem(id: string, index: number): Promise<Session> {
  const res = await fetch(`${BASE}/${id}/items/${index}`, { method: 'DELETE' });
  return sessionFetch(res);
}

export async function updateItem(id: string, index: number, item: Item): Promise<Session> {
  const res = await fetch(`${BASE}/${id}/items/${index}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(item),
  });
  return sessionFetch(res);
}

export async function setTax(id: string, tax: number): Promise<Session> {
  const res = await fetch(`${BASE}/${id}/tax`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tax }),
  });
  return sessionFetch(res);
}

export async function calculate(id: string): Promise<Record<string, number>> {
  const res = await fetch(`${BASE}/${id}/calculate`);
  return res.json();
}
