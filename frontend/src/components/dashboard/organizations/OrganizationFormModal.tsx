"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { ApiError } from "@/lib/api";
import {
  createOrganization,
  updateOrganization,
} from "@/lib/organizations";
import type {
  CreateOrganizationPayload,
  OrganizationApiRecord,
  UpdateOrganizationPayload,
} from "@/types/organization";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

interface OrganizationFormModalProps {
  mode: "create" | "edit";
  organization?: OrganizationApiRecord | null;
  onClose: () => void;
  onSaved: (org: OrganizationApiRecord) => void;
}

export function OrganizationFormModal({
  mode,
  organization,
  onClose,
  onSaved,
}: OrganizationFormModalProps) {
  const [name, setName] = useState(organization?.name ?? "");
  const [slug, setSlug] = useState(organization?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [description, setDescription] = useState(
    organization?.description ?? "",
  );
  const [logoUrl, setLogoUrl] = useState(organization?.logoUrl ?? "");
  const [contactEmail, setContactEmail] = useState(
    organization?.contactEmail ?? "",
  );
  const [contactPhone, setContactPhone] = useState(
    organization?.contactPhone ?? "",
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  function handleNameChange(value: string) {
    setName(value);
    if (mode === "create" && !slugEdited) {
      setSlug(slugify(value));
    }
  }

  function validateForm(): boolean {
    const errors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedSlug = slug.trim().toLowerCase();
    const trimmedDesc = description.trim();
    const trimmedLogo = logoUrl.trim();
    const trimmedEmail = contactEmail.trim();
    const trimmedPhone = contactPhone.trim();

    if (trimmedName.length < 2 || trimmedName.length > 180) {
      errors.name = "Name must be between 2 and 180 characters.";
    }
    if (trimmedSlug.length < 2 || trimmedSlug.length > 120) {
      errors.slug = "Slug must be between 2 and 120 characters.";
    } else if (!SLUG_REGEX.test(trimmedSlug)) {
      errors.slug =
        "Slug must contain only lowercase letters, numbers, and single hyphens.";
    }
    if (trimmedDesc.length > 2000) {
      errors.description = "Description cannot exceed 2000 characters.";
    }
    if (trimmedLogo) {
      if (trimmedLogo.length > 1000) {
        errors.logoUrl = "Logo URL cannot exceed 1000 characters.";
      } else if (!isValidHttpUrl(trimmedLogo)) {
        errors.logoUrl = "Logo URL must start with http:// or https://.";
      }
    }
    if (trimmedEmail) {
      if (trimmedEmail.length > 255) {
        errors.contactEmail = "Contact email cannot exceed 255 characters.";
      } else if (!EMAIL_REGEX.test(trimmedEmail)) {
        errors.contactEmail = "Please enter a valid email address.";
      }
    }
    if (trimmedPhone.length > 30) {
      errors.contactPhone = "Contact phone cannot exceed 30 characters.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      const trimmedName = name.trim();
      const trimmedSlug = slug.trim().toLowerCase();
      const trimmedDesc = description.trim();
      const trimmedLogo = logoUrl.trim();
      const trimmedEmail = contactEmail.trim().toLowerCase();
      const trimmedPhone = contactPhone.trim();

      let saved: OrganizationApiRecord;

      if (mode === "create") {
        const payload: CreateOrganizationPayload = {
          name: trimmedName,
          slug: trimmedSlug,
        };
        if (trimmedDesc) payload.description = trimmedDesc;
        if (trimmedLogo) payload.logoUrl = trimmedLogo;
        if (trimmedEmail) payload.contactEmail = trimmedEmail;
        if (trimmedPhone) payload.contactPhone = trimmedPhone;

        saved = await createOrganization(payload);
      } else {
        if (!organization) {
          throw new Error("Missing organization to update.");
        }
        // Only send permitted profile fields that match UpdateOrganizationDto.
        // Protected fields (id, status, createdBy, timestamps) are never sent.
        const payload: UpdateOrganizationPayload = {};
        if (trimmedName !== organization.name) payload.name = trimmedName;
        if (trimmedSlug !== organization.slug) payload.slug = trimmedSlug;
        if (trimmedDesc !== (organization.description ?? "")) {
          payload.description = trimmedDesc;
        }
        if (trimmedLogo !== (organization.logoUrl ?? "") && trimmedLogo) {
          payload.logoUrl = trimmedLogo;
        }
        if (
          trimmedEmail !== (organization.contactEmail ?? "").toLowerCase() &&
          trimmedEmail
        ) {
          payload.contactEmail = trimmedEmail;
        }
        if (trimmedPhone !== (organization.contactPhone ?? "")) {
          payload.contactPhone = trimmedPhone;
        }

        if (Object.keys(payload).length === 0) {
          setServerError("No changes detected to save.");
          setSubmitting(false);
          return;
        }

        saved = await updateOrganization(organization.id, payload);
      }

      onSaved(saved);
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError(error.message);
      } else {
        setServerError("Unable to save organization. Please try again.");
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
      aria-labelledby="org-form-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="org-form-title"
              className="text-base font-bold text-slate-900"
            >
              {mode === "create" ? "Add Organization" : "Edit Organization"}
            </h2>
            <p className="text-xs text-slate-500">
              {mode === "create"
                ? "Create a new cricket board or regional association."
                : "Update permitted organization profile details."}
            </p>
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

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6" noValidate>
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{serverError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="org-name"
              className="block text-sm font-medium text-slate-700"
            >
              Organization name <span className="text-rose-500">*</span>
            </label>
            <input
              id="org-name"
              type="text"
              required
              maxLength={180}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Islamabad Cricket Board"
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pitch-600 focus:bg-white focus:outline-none"
            />
            {fieldErrors.name && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="org-slug"
              className="block text-sm font-medium text-slate-700"
            >
              Slug <span className="text-rose-500">*</span>
            </label>
            <input
              id="org-slug"
              type="text"
              required
              maxLength={120}
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(e.target.value.toLowerCase());
              }}
              placeholder="e.g. islamabad-cricket-board"
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-pitch-600 focus:bg-white focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Lowercase letters, numbers, and single hyphens only.
            </p>
            {fieldErrors.slug && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.slug}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="org-email"
                className="block text-sm font-medium text-slate-700"
              >
                Contact email
              </label>
              <input
                id="org-email"
                type="email"
                maxLength={255}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="contact@org.test"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pitch-600 focus:bg-white focus:outline-none"
              />
              {fieldErrors.contactEmail && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.contactEmail}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="org-phone"
                className="block text-sm font-medium text-slate-700"
              >
                Contact phone
              </label>
              <input
                id="org-phone"
                type="text"
                maxLength={30}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+92 300 1234567"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pitch-600 focus:bg-white focus:outline-none"
              />
              {fieldErrors.contactPhone && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.contactPhone}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="org-logo"
              className="block text-sm font-medium text-slate-700"
            >
              Logo URL
            </label>
            <input
              id="org-logo"
              type="url"
              maxLength={1000}
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pitch-600 focus:bg-white focus:outline-none"
            />
            {fieldErrors.logoUrl && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.logoUrl}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="org-description"
              className="block text-sm font-medium text-slate-700"
            >
              Description
            </label>
            <textarea
              id="org-description"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of this organization..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-pitch-600 focus:bg-white focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.description}
              </p>
            )}
          </div>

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
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-pitch-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Create Organization" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
