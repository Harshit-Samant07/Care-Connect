import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import LocationPicker from "../components/LocationPicker";
import MedicineCard from "../components/MedicineCard";
import { Field, Notice } from "../components/ui";
import { donorRef, publicLocation } from "../services/contact";
import { cleanPhoto } from "../services/photo";
import { uploadToCloudinary } from "../services/cloudinary";
import { cloudinaryConfig } from "../lib/config";
import { db } from "../services/firebase";
import { errorMessage } from "../lib/errors";
import { conditionOptions, rupees } from "../lib/format";
import type { Coords } from "../services/geo";
import { seekerPrice } from "../lib/price";
import { useAuth } from "../state/auth";

/** A pack is good through the end of its expiry day, in the donor's time zone. */
const endOfDay = (day: string) => new Date(`${day}T23:59:59`);

const schema = z.object({
  name: z.string().trim().min(2, "Enter the medicine's name"),
  use: z.string().trim().min(2, "Say what it's for"),
  mrp: z.number("Enter the printed price").positive("Enter the printed price"),
  expiry: z.string().min(1, "Pick the expiry date")
    .refine((v) => !v || endOfDay(v).getTime() > Date.now(), "Expired medicine can't be listed"),
  quantity: z.number("Enter how many").int("Use a whole number").positive("Enter at least 1"),
  condition: z.enum(["sealed", "unopened", "strip-intact"]),
});
type FormValues = z.infer<typeof schema>;

const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_PHOTO = 4 * 1024 * 1024;

export default function AddMedicine() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [loc, setLoc] = useState<Coords | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string>();
  const [locError, setLocError] = useState<string>();
  const [saveError, setSaveError] = useState<string>();

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", use: "", expiry: "", condition: "sealed", quantity: 1 },
  });
  const draft = watch();
  const mrp = draft.mrp;
  const draftExpiry = endOfDay(draft.expiry);

  useEffect(() => {
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(next?: File) {
    if (!next) return;
    if (!PHOTO_TYPES.includes(next.type)) { setPhotoError("Use a JPG, PNG or WebP photo"); return; }
    if (next.size > MAX_PHOTO) { setPhotoError("That photo is over 4 MB. Choose a smaller one"); return; }
    setPhotoError(undefined);
    setFile(next);
  }

  function checkExtras() {
    setPhotoError(file ? undefined : "Add a photo of the pack");
    setLocError(loc ? undefined : "Set where the medicine can be collected");
    return !!file && !!loc;
  }

  async function submit(v: FormValues) {
    setSaveError(undefined);
    if (!checkExtras() || !user || !file || !loc) return;
    const { cloudName, preset } = cloudinaryConfig;
    if (!cloudName || !preset) {
      setSaveError("Photo upload isn't set up. Add VITE_CLOUD_NAME and VITE_CLOUD_PRESET to .env.");
      return;
    }
    try {
      const photoUrl = await uploadToCloudinary(await cleanPhoto(file), cloudName, preset);
      const listing = doc(collection(db, "medicines"));
      const batch = writeBatch(db);
      batch.set(donorRef(listing.id), { email: user.email ?? "" });
      batch.set(listing, {
        ownerId: user.uid,
        name: v.name,
        use: v.use,
        mrp: v.mrp,
        priceForSeeker: seekerPrice(v.mrp),
        expiry: endOfDay(v.expiry),
        quantity: v.quantity,
        condition: v.condition,
        photoUrl,
        ...publicLocation(loc),
        status: "available",
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      nav("/dashboard", { state: { listed: v.name } });
    } catch (e) {
      setSaveError(errorMessage(e, "Couldn't list this medicine. Try again."));
    }
  }

  return (
    <div className="page">
      <h1>Donate medicine</h1>
      <p className="mt-3 max-w-xl text-lg text-muted">Only list packs that are sealed and in date. Only the person who reserves it can see your email.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
      <form onSubmit={handleSubmit(submit, checkExtras)} noValidate className="space-y-5">
        <section className="panel space-y-5">
          <h2>The medicine</h2>
          <Field label="Name and strength" error={errors.name?.message}><input {...register("name")} className="input" placeholder="Paracetamol 650" /></Field>
          <Field label="What it's for" error={errors.use?.message} hint="Include the dosage and what's in the pack">
            <textarea {...register("use")} rows={3} className="input py-3" placeholder="Fever and pain. Two unopened strips of 10" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Expiry date" error={errors.expiry?.message}><input type="date" {...register("expiry")} className="input" /></Field>
            <Field label="Condition"><select {...register("condition")} className="input">{conditionOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Quantity" error={errors.quantity?.message}><input type="number" min={1} {...register("quantity", { valueAsNumber: true })} className="input" /></Field>
            <Field
              label="Printed price, MRP (₹)"
              error={errors.mrp?.message}
              hint={mrp > 0 ? `Seekers pay ${rupees(seekerPrice(mrp))}. Approved NGOs pay nothing` : "Seekers pay 30% of this"}
            >
              <input type="number" min={0} step="any" {...register("mrp", { valueAsNumber: true })} className="input" />
            </Field>
          </div>
        </section>

        <section className="panel">
          <h2>Photo of the pack</h2>
          <label
            className="mt-4 flex min-h-[180px] cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#8791aa] bg-mist text-center focus-within:border-brand hover:border-brand"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
          >
            <input type="file" accept={PHOTO_TYPES.join(",")} className="sr-only" aria-invalid={!!photoError} aria-describedby="photo-note" onChange={(e) => pick(e.target.files?.[0])} />
            {previewUrl ? (
              <img src={previewUrl} alt="Your photo" className="max-h-80 w-full object-contain" />
            ) : (
              <span className="p-6"><span className="font-semibold text-brand underline underline-offset-4">Choose a photo</span> or drop one here</span>
            )}
          </label>
          <p id="photo-note" className={`mt-2 text-sm ${photoError ? "text-red" : "text-muted"}`}>
            {photoError ?? (file ? `${file.name}. Click the photo to change it` : "JPG, PNG or WebP, up to 4 MB. Show the expiry date if you can")}
          </p>
        </section>

        <section className="panel">
          <h2>Pickup point</h2>
          <p className="mb-4 mt-2 text-muted">We only save roughly where it is, to within about 200 metres. You can choose somewhere public nearby.</p>
          <LocationPicker value={loc} onChange={(c) => { setLoc(c); if (c) setLocError(undefined); }} />
          {locError && <p role="alert" className="mt-3 text-sm text-red">{locError}</p>}
        </section>

        {saveError && <Notice>{saveError}</Notice>}
        <button disabled={isSubmitting} className="btn btn-primary w-full sm:w-auto">{isSubmitting ? "Listing…" : "List medicine"}</button>
      </form>
      <aside className="hidden lg:sticky lg:top-24 lg:block" aria-label="Preview of your listing">
        <h2>How it will look</h2>
        <div className="mt-4">
          <MedicineCard
            m={{
              name: draft.name || "Name and strength",
              use: draft.use || "What it's for",
              mrp: mrp > 0 ? mrp : 0,
              expiry: Number.isNaN(draftExpiry.getTime()) ? new Date(Date.now() + 90 * 864e5) : draftExpiry,
              condition: draft.condition,
              quantity: draft.quantity || 1,
              photoUrl: previewUrl ?? undefined,
            }}
            price={mrp > 0 ? seekerPrice(mrp) : 0}
          />
        </div>
      </aside>
      </div>
    </div>
  );
}
