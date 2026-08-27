import { useEffect, useState } from "react";
import { usePostSse } from "../lib/useSse.js";
import ProgressLog from "../components/ProgressLog.js";

// Kept as a local, frontend-only shape (not imported from @ai-job-search/shared)
// so the frontend build has no dependency on the shared workspace package's
// build step - same reasoning as lib/api.ts's DTOs.
interface SetupFormValues {
  identity: {
    name: string;
    location: string;
    phone: string;
    email: string;
    linkedinUrl: string;
    githubUrl: string;
    employmentStatus: string;
    constraints: string;
    cvLanguage: string;
  };
  languages: string;
  education: string;
  experience: string;
  independentProjects: string;
  technicalSkills: string;
  publications: string;
  awards: string;
  behavioralProfile: string;
  careerGoals: string;
  excitingWork: string;
  dealBreakers: string;
  salaryExpectations: string;
  searchRoleTitles: string;
  searchKeySkills: string;
  targetCompanies: string;
  geographicScope: string;
  enableDanishPortals: boolean;
}

const EMPTY_FORM: SetupFormValues = {
  identity: {
    name: "",
    location: "",
    phone: "",
    email: "",
    linkedinUrl: "",
    githubUrl: "",
    employmentStatus: "",
    constraints: "",
    cvLanguage: "",
  },
  languages: "",
  education: "",
  experience: "",
  independentProjects: "",
  technicalSkills: "",
  publications: "",
  awards: "",
  behavioralProfile: "",
  careerGoals: "",
  excitingWork: "",
  dealBreakers: "",
  salaryExpectations: "",
  searchRoleTitles: "",
  searchKeySkills: "",
  targetCompanies: "",
  geographicScope: "",
  enableDanishPortals: false,
};

interface DetectResponse {
  documents: Record<string, string[]>;
  origin: string | null;
  isPublicFork: boolean | null;
}

function TextField({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}) {
  return (
    <label style={{ display: "block", marginBottom: "0.6rem", fontSize: "0.85rem" }}>
      <div style={{ marginBottom: "0.2rem", color: "var(--muted)" }}>{label}</div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        style={{
          width: "100%",
          padding: "0.5rem 0.65rem",
          borderRadius: "6px",
          border: "1px solid var(--border)",
          background: "#0d0f13",
          color: "var(--text)",
        }}
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  disabled,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  placeholder?: string;
}) {
  return (
    <label style={{ display: "block", marginBottom: "0.75rem", fontSize: "0.85rem" }}>
      <div style={{ marginBottom: "0.2rem", color: "var(--muted)" }}>{label}</div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        rows={3}
        style={{
          width: "100%",
          padding: "0.5rem 0.65rem",
          borderRadius: "6px",
          border: "1px solid var(--border)",
          background: "#0d0f13",
          color: "var(--text)",
          fontFamily: "inherit",
          resize: "vertical",
        }}
      />
    </label>
  );
}

export default function Setup() {
  const [form, setForm] = useState<SetupFormValues>(EMPTY_FORM);
  const [detect, setDetect] = useState<DetectResponse | null>(null);
  const setup = usePostSse();

  useEffect(() => {
    fetch("/api/setup/detect", { credentials: "include" })
      .then((r) => r.json())
      .then(setDetect)
      .catch(() => {});
  }, []);

  const running = setup.status === "running";

  function updateIdentity<K extends keyof SetupFormValues["identity"]>(key: K, value: string) {
    setForm((f) => ({ ...f, identity: { ...f.identity, [key]: value } }));
  }

  function update<K extends keyof SetupFormValues>(key: K, value: SetupFormValues[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSubmit() {
    setup.start("/api/setup/run", form);
  }

  return (
    <div>
      <h2>Profile Setup</h2>

      {detect?.isPublicFork && (
        <div className="card" style={{ borderColor: "#f87171" }}>
          <strong>Heads up:</strong> your git origin (<code>{detect.origin}</code>) is a public GitHub
          fork. Submitting this form writes your personal data into tracked files. Keep any resulting
          commits local, or push to a private repository instead.
        </div>
      )}

      {detect && Object.values(detect.documents).some((files) => files.length > 0) && (
        <div className="card">
          Found files in <code>documents/</code>:{" "}
          {Object.entries(detect.documents)
            .filter(([, files]) => files.length > 0)
            .map(([dir, files]) => `${dir} (${files.length})`)
            .join(", ")}
          . This form drives Path C (interview mode) directly — reading and cross-referencing your
          documents folder (Path A) isn't wired up here yet.
        </div>
      )}

      <div className="card">
        <h3>Identity</h3>
        <TextField label="Name" value={form.identity.name} onChange={(v) => updateIdentity("name", v)} disabled={running} />
        <TextField label="Location" value={form.identity.location} onChange={(v) => updateIdentity("location", v)} disabled={running} />
        <TextField label="Phone" value={form.identity.phone} onChange={(v) => updateIdentity("phone", v)} disabled={running} />
        <TextField label="Email" value={form.identity.email} onChange={(v) => updateIdentity("email", v)} disabled={running} />
        <TextField label="LinkedIn URL" value={form.identity.linkedinUrl} onChange={(v) => updateIdentity("linkedinUrl", v)} disabled={running} />
        <TextField label="GitHub URL" value={form.identity.githubUrl} onChange={(v) => updateIdentity("githubUrl", v)} disabled={running} />
        <TextField label="Employment status" value={form.identity.employmentStatus} onChange={(v) => updateIdentity("employmentStatus", v)} disabled={running} />
        <TextField label="Commute / location constraints" value={form.identity.constraints} onChange={(v) => updateIdentity("constraints", v)} disabled={running} />
        <TextField label="CV language (default: English)" value={form.identity.cvLanguage} onChange={(v) => updateIdentity("cvLanguage", v)} disabled={running} />
      </div>

      <div className="card">
        <h3>Background</h3>
        <TextAreaField label={'Languages you work in professionally, with level (e.g. "English - C1 fluent; German - A2")'} value={form.languages} onChange={(v) => update("languages", v)} disabled={running} />
        <TextAreaField label="Education (degree, institution, years, key topics)" value={form.education} onChange={(v) => update("education", v)} disabled={running} />
        <TextAreaField label="Professional experience (title, company, dates, location, key achievements)" value={form.experience} onChange={(v) => update("experience", v)} disabled={running} />
        <TextAreaField label="Independent / side projects" value={form.independentProjects} onChange={(v) => update("independentProjects", v)} disabled={running} />
        <TextAreaField label="Technical skills" value={form.technicalSkills} onChange={(v) => update("technicalSkills", v)} disabled={running} />
        <TextAreaField label="Publications" value={form.publications} onChange={(v) => update("publications", v)} disabled={running} />
        <TextAreaField label="Awards" value={form.awards} onChange={(v) => update("awards", v)} disabled={running} />
        <TextAreaField label="Behavioral profile (formal assessment results, or how you'd describe your work style)" value={form.behavioralProfile} onChange={(v) => update("behavioralProfile", v)} disabled={running} />
      </div>

      <div className="card">
        <h3>Career Goals</h3>
        <TextAreaField label="Career goals" value={form.careerGoals} onChange={(v) => update("careerGoals", v)} disabled={running} />
        <TextAreaField label="What excites you about future work" value={form.excitingWork} onChange={(v) => update("excitingWork", v)} disabled={running} />
        <TextAreaField label="Deal-breakers / must-haves" value={form.dealBreakers} onChange={(v) => update("dealBreakers", v)} disabled={running} />
        <TextField label="Salary expectations (optional)" value={form.salaryExpectations} onChange={(v) => update("salaryExpectations", v)} disabled={running} />
      </div>

      <div className="card">
        <h3>Job Search Configuration</h3>
        <TextAreaField label="Role titles to search for" value={form.searchRoleTitles} onChange={(v) => update("searchRoleTitles", v)} disabled={running} placeholder="Data Scientist, ML Engineer, ..." />
        <TextAreaField label="Key skills as search terms" value={form.searchKeySkills} onChange={(v) => update("searchKeySkills", v)} disabled={running} />
        <TextAreaField label="Target companies (optional)" value={form.targetCompanies} onChange={(v) => update("targetCompanies", v)} disabled={running} />
        <TextAreaField label="Geographic scope / commute tiers" value={form.geographicScope} onChange={(v) => update("geographicScope", v)} disabled={running} />
        <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}>
          <input
            type="checkbox"
            checked={form.enableDanishPortals}
            onChange={(e) => update("enableDanishPortals", e.target.checked)}
            disabled={running}
          />
          Enable the Danish job portal skills (Jobindex, Jobbank, Jobdanmark, Jobnet)
        </label>
      </div>

      <button onClick={handleSubmit} disabled={running || form.identity.name.trim().length === 0}>
        {running ? "Running /setup…" : "Run Setup"}
      </button>

      {setup.status !== "idle" && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <ProgressLog events={setup.events} />
          {setup.error && <div className="error-text">{setup.error}</div>}
        </div>
      )}
    </div>
  );
}
