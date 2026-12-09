"use client";

import { useEffect, useState } from "react";
import ItemsTab from "./ItemsTab";
import ListsTab from "./ListsTab";
import type { Entry, Product, ShoppingActions, ShopList } from "./shopping";

type Tab = "lists" | "items";

async function api(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, data };
}

export default function ShoppingView() {
    const [tab, setTab] = useState<Tab>("lists");
    const [products, setProducts] = useState<Product[]>([]);
    const [lists, setLists] = useState<ShopList[]>([]);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        Promise.all([api("/api/products", "GET"), api("/api/lists", "GET")])
            .then(([p, l]) => {
                if(p.ok) setProducts(p.data.products);
                else setError(p.data.error ?? "Could not load items.");
                if(l.ok) {
                    setLists(l.data.lists);
                    setActiveId(l.data.lists[0]?.id ?? null);
                } else {
                    setError(l.data.error ?? "Could not load lists.");
                }
            })
            .catch(() => setError("Could not reach the server."))
            .finally(() => setLoaded(true));
    }, []);

    async function call(url: string, method: string, body?: unknown) {
        try{
            const res = await api(url, method, body);
            if(!res.ok) {
                setError(res.data.error ?? "Something went wrong.");
                return null;
            }
            setError("");
            return res.data;
        } catch {
            setError("Could not reach the server.");
            return null;
        }
    }

    function patchEntries(listId: string, change: (entries: Entry[]) => Entry[]) {
        setLists((c) => c.map((l) => (l.id === listId ? { ...l, entries: change(l.entries) } : l)));
    }

    function upsertEntry(listId: string, entry: Entry) {
        patchEntries(listId, (entries) =>
            entries.some((e) => e.id === entry.id)
                ? entries.map((e) => (e.id === entry.id ? entry : e))
                : [entry, ...entries]
        );
    }

    const actions: ShoppingActions = {
        async createList(name) {
            const data = await call("/api/lists", "POST", { name });
            if (!data) return null;
            setLists((c) => [...c, data.list]);
            return data.list.id as string;
        },
        async renameList(id, name) {
            const data = await call(`/api/lists/${id}`, "PATCH", { name });
            if (data) setLists((c) => c.map((l) => (l.id === id ? { ...l, name: data.list.name } : l)));
        },
        async deleteList(id) {
            const data = await call(`/api/lists/${id}`, "DELETE");
            if(data) setLists((c) => c.filter((l) => l.id !== id));
        },
        async addProduct(listId, productId) {
            const data = await call(`/api/lists/${listId}/entries`, "POST", { productId });
            if(data) upsertEntry(listId, data.entry);
        },
        async addCustom(listId, name, price) {
            const data = await call(`/api/lists/${listId}/entries`, "POST", { name, price });
            if(data) upsertEntry(listId, data.entry);
        },
        async setChecked(listId, entryId, checked) {
            const data = await call(`/api/entries/${entryId}`, "PATCH", { checked });
            if(data) upsertEntry(listId, data.entry);
        },
        async setQuantity(listId, entryId, quantity){
            const data = await call(`/api/entries/${entryId}`, "PATCH", { quantity });
            if (data) upsertEntry(listId, data.entry);
        },
        async removeEntry(listId, entryId) {
            const data = await call(`/api/entries/${entryId}`, "DELETE");
            if(data) patchEntries(listId, (entries) => entries.filter((e) => e.id !== entryId));
        },
        async clearChecked(listId) {
            const data = await call(`/api/lists/${listId}/entries`, "DELETE");
            if(data) patchEntries(listId, (entries) => entries.filter((e) => !e.checked));
        },
        async createProduct(name, price) {
            const data = await call("/api/products", "POST", {name, price });
            if(!data) return false;
            setProducts((c) => [...c, data.product]);
            return true;
        },
        async updateProduct(id, name, price) {
            const data = await call(`/api/products/${id}`, "PATCH", { name, price });
            if (!data) return false;
            setProducts((c) => c.map((p) => (p.id === id ? data.product : p)));
            return true;
        },
        async deleteProduct(id) {
            const data = await call(`/api/products/${id}`, "DELETE");
            if(!data) return;
            setProducts((c) => c.filter((p) => p.id !== id));
            setLists((c) =>
                c.map((l) => ({
                    ...l,
                    entries: l.entries.map((e) => (e.productId === id ? { ...e, productId: null } : e)),
                }))
            );
        },
    };

    if (!loaded) {
        return <div className="mt-8 h-64 animate-pulse rounded-2xl bg-card/60" />;
    }

    const tabs: { value: Tab; label: string; count: number}[] = [
        { value: "lists", label: "Lists", count: lists.length },
        { value: "items", label: "Items", count: products.length },
    ];

    return (
        <div className="mt-8">
            {error && (
                <p role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 dark:bg-red-500/15 dark:text-red-400">
                    {error}
                    <button type="button" onClick={() => setError("")} aria-label="Dismiss" className="shrink-0 px-1">
                        ×
                    </button>
                </p>
            )}
            <div role="tablist" aria-label="Shopping sections" className="inline-flex rounded-full border border-border bg-card p-1">
                {tabs.map((t) => (
                    <button key={t.value} type="button" role="tab" aria-selected={tab === t.value}
                    onClick={() => setTab(t.value)} className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                        tab === t.value
                        ? "bg-primary text-white"
                        : "text-muted hover:text-foreground"
                    }`}>
                        {t.label}{" "}
                        <span className="opacity-70">{t.count}</span>
                    </button>
                ))}
            </div>

            {tab === "lists" ? (
                <ListsTab lists={lists} products={products} activeId={activeId} setActiveId={setActiveId} actions={actions}/>
            ) : (
                <ItemsTab products={products} actions={actions}/>
            )}
        </div>
    );
}