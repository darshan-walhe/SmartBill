import { apiClient, unwrap } from "./client";
import type { Page } from "../types/api";

export type TicketCategory =
  | "BILLING"
  | "TECHNICAL"
  | "GST_COMPLIANCE"
  | "ACCOUNT"
  | "FEATURE_REQUEST"
  | "OTHER";

export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type TicketStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export interface TicketMessage {
  id: string;
  senderUserId: string;
  senderName: string;
  senderRole: string;
  body: string;
  createdAt: string;
}

export interface TicketSummary {
  id: string;
  companyId: string;
  companyName: string;
  createdByUserId: string;
  createdByName: string;
  createdByEmail: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
}

export interface TicketDetail extends Omit<TicketSummary, "messageCount"> {
  description: string;
  messages: TicketMessage[];
}

export interface CreateTicketRequest {
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

export const supportApi = {
  createTicket: (body: CreateTicketRequest) =>
    unwrap<TicketDetail>(apiClient.post("/api/support/tickets", body)),

  listTickets: (page = 0, size = 10) =>
    unwrap<Page<TicketSummary>>(
      apiClient.get("/api/support/tickets", { params: { page, size } })
    ),

  getTicket: (id: string) =>
    unwrap<TicketDetail>(apiClient.get(`/api/support/tickets/${id}`)),

  replyTicket: (id: string, body: string) =>
    unwrap<TicketDetail>(apiClient.post(`/api/support/tickets/${id}/reply`, { body })),
};

export const adminSupportApi = {
  listTickets: (status?: TicketStatus, page = 0, size = 10) =>
    unwrap<Page<TicketSummary>>(
      apiClient.get("/api/admin/support/tickets", {
        params: { ...(status ? { status } : {}), page, size },
      })
    ),

  getTicket: (id: string) =>
    unwrap<TicketDetail>(apiClient.get(`/api/admin/support/tickets/${id}`)),

  replyTicket: (id: string, body: string) =>
    unwrap<TicketDetail>(apiClient.post(`/api/admin/support/tickets/${id}/reply`, { body })),

  updateStatus: (id: string, status: TicketStatus) =>
    unwrap<TicketDetail>(
      apiClient.patch(`/api/admin/support/tickets/${id}/status`, { status })
    ),
};
