import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminSupportApi,
  type TicketPriority,
  type TicketStatus,
} from "../../../api/support";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import { Icon } from "../../../components/Icon";
import { useToast } from "../../../components/ui/Toast";

const STATUS_FILTERS: { label: string; value?: TicketStatus }[] = [
  { label: "All", value: undefined },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" },
];

const statusTone: Record<TicketStatus, "info" | "warning" | "success" | "neutral"> = {
  OPEN: "info",
  IN_PROGRESS: "warning",
  RESOLVED: "success",
  CLOSED: "neutral",
};

const priorityTone: Record<TicketPriority, "neutral" | "info" | "warning" | "danger"> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  URGENT: "danger",
};

export function AdminSupportPage() {
  const queryClient = useQueryClient();
  const { show } = useToast();
  const [statusFilter, setStatusFilter] = useState<TicketStatus | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const { data: ticketsPage, isLoading } = useQuery({
    queryKey: ["admin", "support", "tickets", statusFilter ?? "ALL", page],
    queryFn: () => adminSupportApi.listTickets(statusFilter, page, 10),
  });

  const { data: activeTicket, isLoading: detailLoading } = useQuery({
    queryKey: ["admin", "support", "ticket", selectedId],
    queryFn: () => adminSupportApi.getTicket(selectedId!),
    enabled: Boolean(selectedId),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      adminSupportApi.replyTicket(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "support", "ticket", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "support", "tickets"] });
      setReplyText("");
      show("Reply sent to tenant", "success");
    },
    onError: (err: Error) => show(err.message, "danger"),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TicketStatus }) =>
      adminSupportApi.updateStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "support", "ticket", selectedId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "support", "tickets"] });
      show("Ticket status updated", "success");
    },
    onError: (err: Error) => show(err.message, "danger"),
  });

  const tickets = ticketsPage?.content ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg text-on-surface">Platform Support Desk</h1>
          <p className="text-body-md text-on-surface-variant">
            Triage, respond to, and resolve support tickets submitted by tenant companies.
          </p>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.value;
          return (
            <button
              key={f.label}
              onClick={() => {
                setStatusFilter(f.value);
                setPage(0);
              }}
              className={`px-4 py-2 rounded-lg text-label-md font-bold transition-colors ${
                active
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Tickets Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-body-md text-on-surface-variant">
            Loading support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Icon name="inbox" size={32} className="text-on-surface-variant mx-auto" />
            <p className="text-title-md font-bold text-on-surface">No tickets found</p>
            <p className="text-body-md text-on-surface-variant">
              {statusFilter
                ? `No tickets with status ${statusFilter.replace("_", " ")}.`
                : "No tenant support tickets have been submitted yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-label-md text-on-surface-variant uppercase">
                  <th className="px-5 py-3">Company & Requester</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {tickets.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className="hover:bg-surface-container-low/60 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <p className="text-body-md font-bold text-on-surface">{t.companyName}</p>
                      <p className="text-label-md text-on-surface-variant">
                        {t.createdByName} · {t.createdByEmail}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-body-md font-bold text-on-surface">{t.subject}</p>
                      <p className="text-label-md text-on-surface-variant">
                        {t.messageCount} {t.messageCount === 1 ? "reply" : "replies"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-body-md text-on-surface-variant">
                      {t.category.replace("_", " ")}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={priorityTone[t.priority]}>{t.priority}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={statusTone[t.status]} dot>
                        {t.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-label-md text-on-surface-variant">
                      {new Date(t.updatedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {ticketsPage && ticketsPage.totalPages > 1 && (
          <div className="px-5 py-3 border-t border-outline-variant flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">
              Page {ticketsPage.number + 1} of {ticketsPage.totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={ticketsPage.first}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="secondary"
                disabled={ticketsPage.last}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Ticket Detail & Admin Actions Modal */}
      <Modal
        isOpen={Boolean(selectedId)}
        onClose={() => {
          setSelectedId(null);
          setReplyText("");
        }}
        title={activeTicket?.subject ?? "Support Ticket"}
        subtitle={
          activeTicket
            ? `${activeTicket.companyName} · ${activeTicket.createdByName}`
            : undefined
        }
        icon="support_agent"
        maxWidth="max-w-2xl"
      >
        {detailLoading || !activeTicket ? (
          <div className="py-8 text-center text-body-md text-on-surface-variant">
            Loading ticket details...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-variant">
              <div className="flex items-center gap-2">
                <Badge tone={priorityTone[activeTicket.priority]}>{activeTicket.priority}</Badge>
                <Badge tone={statusTone[activeTicket.status]} dot>
                  {activeTicket.status.replace("_", " ")}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-label-md text-on-surface-variant font-bold">Status:</label>
                <select
                  value={activeTicket.status}
                  disabled={statusMutation.isPending}
                  onChange={(e) =>
                    statusMutation.mutate({
                      id: activeTicket.id,
                      status: e.target.value as TicketStatus,
                    })
                  }
                  className="px-3 py-1.5 bg-white border border-outline-variant rounded-lg text-label-md font-bold focus:border-primary"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </div>
            </div>

            <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/60">
              <p className="text-label-md font-bold text-on-surface mb-1">
                {activeTicket.createdByName} ({activeTicket.createdByEmail}) ·{" "}
                {new Date(activeTicket.createdAt).toLocaleString()}
              </p>
              <p className="text-body-md text-on-surface whitespace-pre-wrap">
                {activeTicket.description}
              </p>
            </div>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {activeTicket.messages.map((m) => {
                const isSupport = m.senderRole === "SUPER_ADMIN";
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl p-3.5 border ${
                      isSupport
                        ? "bg-primary/5 border-primary/20 ml-4"
                        : "bg-white border-outline-variant mr-4"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-label-md font-bold text-on-surface">
                        {m.senderName} {isSupport ? "(You)" : ""}
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        {new Date(m.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-body-md text-on-surface whitespace-pre-wrap">{m.body}</p>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!replyText.trim()) return;
                replyMutation.mutate({ id: activeTicket.id, body: replyText.trim() });
              }}
              className="space-y-2 pt-2 border-t border-outline-variant"
            >
              <textarea
                rows={3}
                className="w-full px-3.5 py-2.5 bg-white border border-outline-variant rounded-lg text-body-md focus:border-primary focus:ring-1 focus:ring-primary"
                placeholder="Write a response to the tenant..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  isLoading={replyMutation.isPending}
                  disabled={!replyText.trim()}
                >
                  Send Reply
                </Button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
