const ORDER_EMAIL_KEY = 'golden-stalk-order-emails-v1';

type OrderEmailMap = Record<string, string>;

function readMap(): OrderEmailMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(ORDER_EMAIL_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    const result: OrderEmailMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string') result[key] = value;
    }
    return result;
  } catch {
    return {};
  }
}

export function rememberOrderEmail(orderNumber: string, email: string): void {
  if (typeof window === 'undefined') return;
  const map = readMap();
  map[orderNumber.trim().toUpperCase()] = email.trim().toLowerCase();
  try {
    window.localStorage.setItem(ORDER_EMAIL_KEY, JSON.stringify(map));
  } catch {
    // Storage may be unavailable in private browsing; the order page still accepts manual entry.
  }
}

export function recallOrderEmail(orderNumber: string): string {
  const map = readMap();
  return map[orderNumber.trim().toUpperCase()] ?? '';
}
