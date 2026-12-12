import { useCallback, useEffect, useState } from "react";
import {
  createItem,
  deleteItem,
  listCollection,
  markAllNotificationsRead,
  updateItem,
} from "./api";

// ============ Types ============
export type ProductVisibility = "Category" | "Bulk" | "Both";
export type Product = {
  id: string;
  code: string;
  name: string;
  category: string;
  type: "Regular" | "Premium" | "Others";
  subCategory: string;
  material: string;
  description: string;
  overview?: string;
  specifications?: string[];
  designGuidelines?: string[];
  washCare?: string[];
  samplePrice: number;
  originalPrice: number;
  status: "Active" | "Inactive";
  image: string;
  images?: string[];
  stock: number;
  orders: number;
  rating: number;
  visibility: ProductVisibility;
  colors: { name: string; hex: string; showInCategory: boolean; showInBulk: boolean }[];
   kitItems?: { name: string; price: number }[]; // NEW
  createdAt: string;
};
export type B2BProduct = {
  id: string;
  code: string;
  name: string;
  subCategory: string;
  material: string;
  description: string;
  samplePrice: number;
  originalPrice: number;
  status: "Active" | "Inactive";
  image: string;
  images?: string[];
  createdAt: string;
  overview?: string;
  specifications?: string[];
  designGuidelines?: string[];
  washCare?: string[];
};
export type NewCollectionProduct = {
  id: string;
  code: string;
  name: string;
  material: string;
  description: string;
  samplePrice: number;
  originalPrice: number;
  status: "Active" | "Inactive";
  image: string;
  images?: string[];
  createdAt: string;
  overview?: string;
  specifications?: string[];
  designGuidelines?: string[];
  washCare?: string[];
};
export type WelcomeKitItem = {
  id: string;
  name: string;
  price: number;
  enabled: boolean;
  image: string;
  images?: string[];
  description: string;
};
export type OrderStatus = "Placed" | "Confirmed" | "In Production" | "Shipped" | "Delivered";
export type OrderType = "Normal" | "Bulk" | "B2B" | "New Collection" | "Sales Agent";
export type Order = {
  id: string;
  customerId: string;
  customer: string;
  phone: string;
  email: string;
  address: string;
  companyName?: string;
gstNumber?: string;
notes?: string;
  productId: string;
  productCode: string;
  productName: string;
  category: string;
  productType: string;
  subCategory: string;
  material: string;
  description: string;
  printType: string;
  printLocation: string;
  uploadedLogo: string;
  sizes: Record<string, number>;
  qty: number;
  unitPrice: number;
  printingPrice: number;
  gstPct: number;
  shipping: number;
  type: OrderType;
  // Sales Agent (empty for non-agent orders)
  salesAgentId?: string | null;
  salesAgentCode?: string;
  salesAgentName?: string;
  baseUnitPrice?: number;
  agentUnitPrice?: number;
  agentEarning?: number;
  status: OrderStatus;
  paymentStatus: "Paid" | "Pending" | "Partial" | "Failed" | "Refunded";
  paymentMethod: "UPI" | "Credit Card" | "Net Banking" | "COD" | "Wallet";
  isSample: boolean;
  date: string;
   discountPct: number;
  discountAmt: number;
  totalAmount: number;
  paidAmount: number;
  timeline: { status: OrderStatus; at: string }[];
  invoiceNumber?: string;
    platformEarning?: number;
      agentPayoutStatus?: "Pending" | "Paid";
  agentPayoutAt?: string | null;
};
export type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  totalOrders: number;
  totalSpend: number;
  joinDate: string;
  status: "Active" | "Inactive";
};

export type SalesAgent = {
  id: string;
 code?: string;
  shareToken?: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  status: "Active" | "Inactive";
  joinDate: string;
  createdAt?: string;
  updatedAt?: string;
    payoutStatus?: "Pending" | "Paid";
  payoutUpdatedAt?: string | null;
  panNumber?: string;
  aadhaarNumber?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
  qrCodeUrl?: string;
};
export type Agent = {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  status: "Active" | "Inactive";
  joinDate: string;
  company?: string;
  commissionPct?: number;
  assignedCustomers?: number;
};
export type AgentVisit = {
  id: string;
  agentId: string;
  agentName: string;
  agentCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  companyName: string;
  address: string;
  city: string;
  gstNumber: string;
  visitDate: string;
  nextFollowUp: string;
  outcome: "Interested" | "Follow-up" | "Not Interested" | "Converted" | "Sample Requested";
  requirement: string;
  notes: string;
  createdAt: string;
};
export type Notification = {
  id: string;
  type: "order" | "payment" | "review" | "stock" | "agent" | "system";
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
};
export type Payment = {
  id: string;
  orderId: string;
  customer: string;
  amount: number;
  method: Order["paymentMethod"];
  status: Order["paymentStatus"];
  date: string;
};
export type Review = {
  id: string;
  customer: string;
  product: string;
  productId: string;
  orderId: string;
  rating: number;
  comment: string;
  image: string;
  date: string;
  status: "Approved" | "Pending" | "Rejected";
  verified: boolean;
};
export type Settings = {
  brand: string;
  email: string;
  phone: string;
  address: string;
  currency: string;
  theme: "light" | "dark";
};

export const KEYS = {
  products: "products",
  b2bProducts: "b2bProducts",
  newCollection: "newCollection",
  welcomeKits: "welcomeKits",
  orders: "orders",
  sampleOrders: "sampleOrders",
  customers: "customers",
  agents: "agents",
  agentVisits: "agentVisits",
  notifications: "notifications",
  payments: "payments",
  reviews: "reviews",
  settings: "settings",
    salesAgents: "salesAgents",
} as const;

// ============ Hook ============
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export function useCollection<T extends { id: string }>(key: string, queryParams?: Record<string, any>) {
  const queryClient = useQueryClient();
  const queryKey = queryParams ? ["collection", key, queryParams] : ["collection", key];

  const { data: result, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () => listCollection<T>(key, queryParams),
  });

  const data = result?.data ?? [];
  const pagination = result?.pagination;

  const setAll = useCallback(
    (v: T[]) => {
      if (key === KEYS.notifications && v.every((item) => (item as unknown as Notification).read)) {
        markAllNotificationsRead<T>()
          .then((items) => queryClient.setQueryData(queryKey, { data: items }))
          .catch((err) => console.error(err));
        return;
      }
      queryClient.setQueryData(queryKey, { data: v });
    },
    [key, queryClient, queryKey],
  );

  const addMutation = useMutation({
    mutationFn: (v: Omit<T, "id"> & { id?: string }) => createItem<T>(key, v),
    onMutate: async (v) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<any>(queryKey);
      const optimistic = { ...v, id: v.id ?? `optimistic-${Date.now()}` } as T;
      queryClient.setQueryData<any>(queryKey, (prev: any) => {
        if (!prev) return { data: [optimistic] };
        if (Array.isArray(prev)) return [optimistic, ...prev];
        return { ...prev, data: [optimistic, ...(prev.data || [])] };
      });
      return { previous, optimisticId: optimistic.id };
    },
    onSuccess: (newItem, _vars, context) => {
      queryClient.setQueryData<any>(queryKey, (prev: any) => {
        if (!prev) return prev;
        if (Array.isArray(prev)) return prev.map((x) => (x.id === context?.optimisticId ? newItem : x));
        if (prev.data) return { ...prev, data: prev.data.map((x: any) => (x.id === context?.optimisticId ? newItem : x)) };
        return prev;
      });
    },
    onError: (_err, _v, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<T> }) => updateItem<T>(key, id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<any>(queryKey);
      queryClient.setQueryData<any>(queryKey, (prev: any) => {
        if (!prev) return prev;
        if (Array.isArray(prev)) return prev.map((x) => (x.id === id ? { ...x, ...patch } : x));
        if (prev.data) return { ...prev, data: prev.data.map((x: any) => (x.id === id ? { ...x, ...patch } : x)) };
        return prev;
      });
      return { previous };
    },
    onSuccess: (updatedItem) => {
      queryClient.setQueryData<any>(queryKey, (prev: any) => {
        if (!prev) return prev;
        if (Array.isArray(prev)) return prev.map((x) => (x.id === updatedItem.id ? updatedItem : x));
        if (prev.data) return { ...prev, data: prev.data.map((x: any) => (x.id === updatedItem.id ? updatedItem : x)) };
        return prev;
      });
    },
    onError: (_err, _vars, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteItem(key, id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<any>(queryKey);
      queryClient.setQueryData<any>(queryKey, (prev: any) => {
        if (!prev) return prev;
        if (Array.isArray(prev)) return prev.filter((x) => x.id !== id);
        if (prev.data) return { ...prev, data: prev.data.filter((x: any) => x.id !== id) };
        return prev;
      });
      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKey, context.previous);
      }
    },
  });

  const add = useCallback((v: Omit<T, "id"> & { id?: string }) => addMutation.mutateAsync(v), [addMutation]);
  const update = useCallback(
    (id: string, patch: Partial<T>) => updateMutation.mutateAsync({ id, patch }).then(() => undefined),
    [updateMutation],
  );
  const remove = useCallback((id: string) => removeMutation.mutateAsync(id).then(() => undefined), [removeMutation]);

  return {
    data,
    pagination,
    loading: isLoading,
    error: error ? (error instanceof Error ? error.message : "Failed to load data") : null,
    reload: async () => { await refetch(); },
    setAll,
    add,
    update,
    remove,
  };
}
// ============ Format helpers ============
export function inr(n: number) {
  if (n == null || isNaN(n)) return "₹0";
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}K`;
  return `₹${n.toFixed(0)}`;
}

export function inrFull(n: number) {
  return `₹${(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}
