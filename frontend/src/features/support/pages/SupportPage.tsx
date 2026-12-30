import { useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  supportApi,
  type CreateTicketRequest,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "../../../api/support";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";
import { Modal } from "../../../components/ui/Modal";
import { Icon } from "../../../components/Icon";
import { useToast } from "../../../components/ui/Toast";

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

const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: "BILLING", label: "Billing & Payments" },
  { value: "GST_COMPLIANCE", label: "GST & Compliance" },
  { value: "TECHNICAL", label: "Technical Issue" },
  { value: "ACCOUNT", label: "Account & Access" },
  { value: "FEATURE_REQUEST", label: "Feature Request" },
  { value: "OTHER", label: "Other" },
];

const PRIORITIES: { value: TicketPriority; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
];

const inputClass =
  "w-full px-3.5 py-2.5 bg-white border border-outline-variant rounded-lg text-body-md focus:border-primary focus:ring-1 focus:ring-primary";

export function SupportPage() {
  const queryClient = useQueryClient();
  const { show } = useToast();
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const { data: ticketsPage, isLoading } = useQuery({
    queryKey: ["support", "tickets", page],
    queryFn: () => supportApi.listTickets(page, 10),
  });

  const { data: activeTicket, isLoading: detailLoading } = useQuery({
    queryKey: ["support", "ticket", selectedTicketId],
    queryFn: () => supportApi.getTicket(selectedTicketId!),
    enabled: Boolean(selectedTicketId),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTicketRequest>({
    defaultValues: { category: "TECHNICAL", priority: "MEDIUM" },
  });

  const createMutation = useMutation({
    mutationFn: supportApi.createTicket,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["support", "tickets"] });
      show("Support ticket submitted", "success");
      reset();
      setCreateOpen(false);
      setSelectedTicketId(created.id);
    },
    onError: (err: Error) => show(err.message, "danger"),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => supportApi.replyTicket(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["support", "ticket", selectedTicketId] });
      queryClient.invalidateQueries({ queryKey: ["support", "tickets"] });
      setReplyText("");
      show("Reply sent", "success");
    },
    onError: (err: Error) => show(err.message, "danger"),
  });

  const tickets = ticketsPage?.content ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg text-on-surface">Support Center</h1>
          <p className="text-body-md text-on-surface-variant">
            Raise a ticket with the SmartBill platform team and track responses.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Icon name="add" size={18} />
          New Ticket
        </Button>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-body-md text-on-surface-variant">Loading tickets...</div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Icon name="support_agent" size={24} />
            </div>
            <p className="text-title-md font-bold text-on-surface">No support tickets yet</p>
            <p className="text-body-md text-on-surface-variant max-w-md mx-auto">
              Need help with billing, GST reports, or your account? Open a ticket and our support team will respond.
            </p>
            <Button onClick={() => setCreateOpen(true)}>Create your first ticket</Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-label-md text-on-surface-variant uppercase">
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Replies</th>
                  <th className="px-5 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/60">
                {tickets.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => setSelectedTicketId(t.id)}
                    className="hover:bg-surface-container-low/60 cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <p className="text-body-md font-bold text-on-surface">{t.subject}</p>
                      <p className="text-label-md text-on-surface-variant">Opened by {t.createdByName}</p>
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
                    <td className="px-5 py-3.5 text-body-md text-on-surface-variant">
                      {t.messageCount}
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

      {/* Create Ticket Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Support Ticket"
        subtitle="Describe your issue and our team will get back to you"
        icon="support_agent"
        maxWidth="max-w-xl"
      >
        <form
          onSubmit={handleSubmit((data) => createMutation.mutate(data))}
          className="space-y-4"
        >
          <div>
            <label className="block text-label-md font-bold text-on-surface mb-1">Subject</label>
            <input
              className={inputClass}
              placeholder="e.g. Unable to file GSTR-1 for March"
              {...register("subject", { required: "Subject is required" })}
            />
            {errors.subject && (
              <p className="text-label-md text-error mt-1">{errors.subject.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">Category</label>
              <select className={inputClass} {...register("category")}>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-label-md font-bold text-on-surface mb-1">Priority</label>
              <select className={inputClass} {...register("priority")}>
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-label-md font-bold text-on-surface mb-1">Description</label>
            <textarea
              rows={4}
              className={inputClass}
              placeholder="Share steps to reproduce, invoice numbers, or screenshots details..."
              {...register("description", { required: "Description is required" })}
            />
            {errors.description && (
              <p className="text-label-md text-error mt-1">{errors.description.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Submit Ticket
            </Button>
          </div>
        </form>
      </Modal>

      {/* Ticket Detail & Conversation Modal */}
      <Modal
        isOpen={Boolean(selectedTicketId)}
        onClose={() => {
          setSelectedTicketId(null);
          setReplyText("");
        }}
        title={activeTicket?.subject ?? "Support Ticket"}
        subtitle={
          activeTicket
            ? `${activeTicket.category.replace("_", " ")} · ${activeTicket.priority} priority`
            : undefined
        }
        icon="chat"
        maxWidth="max-w-2xl"
      >
        {detailLoading || !activeTicket ? (
          <div className="py-8 text-center text-body-md text-on-surface-variant">
            Loading conversation...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
              <div className="text-label-md text-on-surface-variant">
                Opened {new Date(activeTicket.createdAt).toLocaleString()}
              </div>
              <Badge tone={statusTone[activeTicket.status]} dot>
                {activeTicket.status.replace("_", " ")}
              </Badge>
            </div>

            <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/60">
              <p className="text-label-md font-bold text-on-surface mb-1">
                {activeTicket.createdByName} ({activeTicket.createdByEmail})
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
                        {m.senderName} {isSupport ? "(Platform Support)" : ""}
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

            {activeTicket.status !== "CLOSED" ? (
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
                  className={inputClass}
                  placeholder="Write a reply..."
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
            ) : (
              <p className="text-label-md text-on-surface-variant text-center pt-2 border-t border-outline-variant">
                This ticket is closed. Open a new ticket if you need further assistance.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
