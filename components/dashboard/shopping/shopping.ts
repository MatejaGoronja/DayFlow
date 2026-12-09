export type Product = {
    id: string;
    name: string;
    price: number | null;
};

export type Entry = {
    id: string;
    productId: string | null;
    name: string;
    price: number | null;
    quantity: number;
    checked: boolean;
};

export type ShopList = {
    id: string;
    name: string;
    entries: Entry[];
};

export function formatPrice(value: number, currency: string) {
  const amount = value.toFixed(2);
  return currency === "RSD" ? `${amount} RSD` : `${currency}${amount}`;
}

export const field = "rounded-lg border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";

export type ShoppingActions = {
    createList: (name: string) => Promise<string | null>;
    renameList: (id: string, name: string) => Promise<void>;
    deleteList: (id: string) => Promise<void>;
    addProduct: (listId: string, productId: string) => Promise<void>;
    addCustom: (listId: string, name: string, price: number | null) => Promise<void>;
    setChecked: (listId: string, entryId: string, checked: boolean) => Promise<void>;
    setQuantity: (listId: string, entryId: string, quantity: number) => Promise<void>;
    removeEntry: (listId: string, entryId: string) => Promise<void>;
    clearChecked: (listId: string) => Promise<void>;
    createProduct: (name: string, price: number | null) => Promise<boolean>;
    updateProduct: (id: string, name: string, price: number | null) => Promise<boolean>;
    deleteProduct: (id: string) => Promise<void>;
}