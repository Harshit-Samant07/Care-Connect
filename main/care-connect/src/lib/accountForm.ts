import { z } from "zod";

export type NGOInfo = {
  orgName: string;
  regNo: string;
  address: string;
  website?: string;
  contact?: string;
};

const optionalText = z.string().trim().optional();

/** NGO fields only count when the NGO box is ticked, so hidden fields can't block the form. */
export const accountSchema = (mode: "login" | "signup") =>
  z
    .object({
      name: optionalText,
      email: z.email("Enter a valid email address"),
      password: z.string().min(6, "Use at least 6 characters"),
      isNgo: z.boolean(),
      orgName: optionalText,
      regNo: optionalText,
      address: optionalText,
      website: optionalText,
      contact: optionalText,
    })
    .superRefine((d, ctx) => {
      if (mode === "login") return;
      const need = (path: keyof typeof d, ok: boolean, message: string) => {
        if (!ok) ctx.addIssue({ code: "custom", message, path: [path] });
      };
      need("name", !!d.name, "Enter your name");
      if (!d.isNgo) return;
      need("orgName", (d.orgName?.length ?? 0) >= 2, "Enter the organisation's name");
      need("regNo", (d.regNo?.length ?? 0) >= 3, "Enter the registration number");
      need("address", (d.address?.length ?? 0) >= 5, "Enter the registered address");
      need("website", !d.website || isWebUrl(d.website), "Enter a full address, like https://example.org");
    });

export type AccountValues = z.infer<ReturnType<typeof accountSchema>>;

export function isWebUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

/** Firestore rejects undefined, so leave out anything that wasn't filled in. */
export function profileFields(name: string, email: string, ngo?: NGOInfo) {
  const details = ngo && Object.fromEntries(Object.entries(ngo).filter(([, v]) => v));
  return { displayName: name, name, email, role: "seeker" as const, ...(details ? { ngo: details } : {}) };
}
