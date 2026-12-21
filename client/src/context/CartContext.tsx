import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Product } from '@shared/api.interface';

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  imageUrl: string;
  priceCents: number;
  dimensions: string;
  edition: string;
  stock: number;
  quantity: number;
}

interface CartContextValue {
  lines: CartLine[];
  isReady: boolean;
  itemCount: number;
  subtotalCents: number;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'golden-stalk-cart-v1';
const CartContext = createContext<CartContextValue | null>(null);

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line.productId === 'string' &&
    typeof line.slug === 'string' &&
    typeof line.name === 'string' &&
    typeof line.imageUrl === 'string' &&
    typeof line.priceCents === 'number' &&
    typeof line.dimensions === 'string' &&
    typeof line.edition === 'string' &&
    typeof line.stock === 'number' &&
    typeof line.quantity === 'number'
  );
}

function readStoredLines(): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartLine).map((line) => ({
      ...line,
      quantity: Math.max(1, Math.min(5, Math.floor(line.quantity))),
    }));
  } catch {
    return [];
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setLines(readStoredLines());
    setIsReady(true);
  }, []);

  useEffect(() => {
    if (!isReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore storage write failures; the cart still works for this session.
    }
  }, [lines, isReady]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    setLines((previous) => {
      const maxQuantity = Math.max(0, Math.min(5, product.stock));
      if (maxQuantity === 0) return previous;
      const existing = previous.find((line) => line.productId === product.id);
      const nextQuantity = Math.min(maxQuantity, quantity);
      if (existing) {
        return previous.map((line) =>
          line.productId === product.id
            ? { ...line, quantity: Math.min(maxQuantity, line.quantity + nextQuantity) }
            : line,
        );
      }
      return [
        ...previous,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          imageUrl: product.imageUrl,
          priceCents: product.priceCents,
          dimensions: product.dimensions,
          edition: product.edition,
          stock: product.stock,
          quantity: nextQuantity,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setLines((previous) =>
      previous.map((line) => {
        if (line.productId !== productId) return line;
        const maxQuantity = Math.max(1, Math.min(5, line.stock));
        return { ...line, quantity: Math.max(1, Math.min(maxQuantity, quantity)) };
      }),
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setLines((previous) => previous.filter((line) => line.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setLines([]);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
    const subtotalCents = lines.reduce(
      (sum, line) => sum + line.priceCents * line.quantity,
      0,
    );
    return {
      lines,
      isReady,
      itemCount,
      subtotalCents,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [lines, isReady, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
