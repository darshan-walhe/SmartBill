import { useQuery } from "@tanstack/react-query";
import { adminApi, type CompanyAdminSummary } from "../../../api/admin";
import { Modal } from "../../../components/ui/Modal";
import { Button } from "../../../components/ui/Button";

interface CompanyDetailModalProps {
  companyId: string | null;
  onClose: () => void;
  onChangePlan: (company: CompanyAdminSummary) => void;
  onToggleStatus: (company: CompanyAdminSummary) => void;
}

export function CompanyDetailModal({
  companyId,
  onClose,
  onChangePlan,
  onToggleStatus,
}: CompanyDetailModalProps) {
  const { data: company, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "company", companyId],
    queryFn: () => adminApi.getCompany(companyId!),
    enabled: Boolean(companyId),
  });

  return (
    <Modal
      isOpen={Boolean(companyId)}
      onClose={onClose}
      title={company?.name ?? "Company Details"}
      subtitle={company ? `ID: ${company.id}` : "Loading company profile"}
      icon="corporate_fare"
      maxWidth="max-w-xl"
      footer={
        company ? (
          <>
            <Button variant="secondary" onClick={onClose}>Close</Button>
            <Button
              variant="secondary"
              onClick={() => {
                onClose();
                onChangePlan(company);
              }}
            >
              Change Plan
            </Button>
            <Button
              variant={company.active ? "danger" : "primary"}
              onClick={() => {
                onClose();
                onToggleStatus(company);
              }}
            >
              {company.active ? "Deactivate" : "Reactivate"}
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>Close</Button>
        )
      }
    >
      {isLoading ? (
        <p className="text-body-md text-on-surface-variant py-6 text-center">Loading company details…</p>
      ) : isError ? (
        <p className="text-body-md text-error py-4">{(error as Error).message}</p>
      ) : company ? (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-md">
          <div>
            <dt className="text-label-md text-on-surface-variant">Subscription Plan</dt>
            <dd className="font-bold text-primary mt-0.5">{company.subscriptionPlan}</dd>
          </div>
          <div>
            <dt className="text-label-md text-on-surface-variant">Status</dt>
            <dd className={`font-bold mt-0.5 ${company.active ? "text-secondary" : "text-error"}`}>
              {company.active ? "Active" : "Deactivated"}
            </dd>
          </div>
          <div>
            <dt className="text-label-md text-on-surface-variant">GSTIN</dt>
            <dd className="font-mono mt-0.5">{company.gstNumber || "—"}</dd>
          </div>
          <div>
            <dt className="text-label-md text-on-surface-variant">Email</dt>
            <dd className="mt-0.5">{company.email || "—"}</dd>
          </div>
          <div>
            <dt className="text-label-md text-on-surface-variant">Mobile</dt>
            <dd className="font-mono mt-0.5">{company.mobile || "—"}</dd>
          </div>
          <div>
            <dt className="text-label-md text-on-surface-variant">Created At</dt>
            <dd className="font-mono mt-0.5">
              {new Date(company.createdAt).toLocaleString("en-IN")}
            </dd>
          </div>
          {company.createdByUserId && (
            <div className="sm:col-span-2">
              <dt className="text-label-md text-on-surface-variant">Created By User ID</dt>
              <dd className="font-mono text-xs mt-0.5">{company.createdByUserId}</dd>
            </div>
          )}
        </dl>
      ) : null}
    </Modal>
  );
}
