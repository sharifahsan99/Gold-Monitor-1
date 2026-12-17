export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  status: "new" | "replied" | "archived";
}

const STORAGE_KEY = "goldmonitor_contact_messages";

const DEFAULT_MESSAGES: ContactMessageItem[] = [
  {
    id: "msg_101",
    name: "Tanvir Ahmed",
    email: "tanvir.ahmed@example.com",
    category: "Price Data Feedback",
    subject: "BAJUS 22K Rate Inquiry",
    message: "Assalamu Alaikum. Could you please verify if today's 22k BAJUS gold price includes VAT and making charges? Thank you.",
    createdAt: "2026-08-10 14:30",
    isRead: false,
    status: "new",
  },
  {
    id: "msg_102",
    name: "Rajesh Sharma",
    email: "rajesh.jewellers@example.in",
    category: "API & Business Partnerships",
    subject: "Gold API Access for Jewellery Store",
    message: "Hi GoldMonitor team, we want to integrate live 24k and 22k gold prices in Indian Rupees on our website. How can we get API key access?",
    createdAt: "2026-08-09 11:15",
    isRead: true,
    status: "replied",
  },
];

export function getStoredContactMessages(): ContactMessageItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_MESSAGES));
      return DEFAULT_MESSAGES;
    }
    return JSON.parse(raw);
  } catch {
    return DEFAULT_MESSAGES;
  }
}

export function saveContactMessage(msg: Omit<ContactMessageItem, "id" | "createdAt" | "isRead" | "status">): ContactMessageItem {
  const current = getStoredContactMessages();
  const newMsg: ContactMessageItem = {
    ...msg,
    id: `msg_${Date.now()}`,
    createdAt: new Date().toLocaleString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    isRead: false,
    status: "new",
  };

  const updated = [newMsg, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to save contact message", err);
  }
  return newMsg;
}

export function updateContactMessageStatus(id: string, updates: Partial<ContactMessageItem>): ContactMessageItem[] {
  const current = getStoredContactMessages();
  const updated = current.map((m) => (m.id === id ? { ...m, ...updates } : m));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to update contact message status", err);
  }
  return updated;
}

export function deleteContactMessage(id: string): ContactMessageItem[] {
  const current = getStoredContactMessages();
  const updated = current.filter((m) => m.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error("Failed to delete contact message", err);
  }
  return updated;
}
