"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, ShieldAlert, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import { updateOrganizationStatus } from "@/lib/organizations";
import type {
  OrganizationApiRecord,
  OrganizationStatus,
} from "@/types/organization";

interface StatusConfirmModalProps {
  organization: OrganizationApiRecord;
  nextStatus: OrganizationStatus;
  onClose: () => void;
  onUpdated: (org: OrganizationApiRecord) => void;
}

export function StatusConfirmModal({
  organization,
  nextStatus,
  onClose,
  onUpdated,
}: StatusConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  async function handleConfirm() {
    setError(null);
    setSubmitting(true);
    try {
      const updated = await updateOrganizationStatus(
        organization.id,
        nextStatus,
      );
      onUpdated(updated);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to update organization status. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-confirm-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            <h2
              id="status-confirm-title"
              className="text-base font-bold text-slate-900"
            >
              Confirm Status Change
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-sm text-slate-700">
            Change the status of{" "}
            <strong className="font-semibold text-slate-900">
              {organization.name}
            </strong>{" "}
            from{" "}
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
              {organization.status}
            </span>{" "}
            to{" "}
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold uppercase text-amber-900">
              {nextStatus}
            </span>
            ?
          </p>

          {nextStatus !== "active" && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              Setting an organization to <strong>{nextStatus}</strong> prevents
              its Organization Admins from accessing it until it is reactivated.
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleConfirm()}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-pitch-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Change
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
