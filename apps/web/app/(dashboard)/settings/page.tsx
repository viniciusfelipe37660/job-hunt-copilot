import { auth } from "@clerk/nextjs/server";
import { apiFetch } from "@/lib/api-client";
import type { CurrentUserDto, DiscoveredJobDto } from "shared-types";
import { ResumeSettingsForm } from "@/components/settings/ResumeSettingsForm";
import { JobAlertsPanel } from "@/components/settings/JobAlertsPanel";

export default async function SettingsPage() {
  const { getToken } = await auth();
  const token = await getToken();
  const [me, jobs] = await Promise.all([
    apiFetch<CurrentUserDto>("/users/me", token),
    apiFetch<DiscoveredJobDto[]>("/job-alerts", token),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-2xl font-semibold">Settings</h1>
      <ResumeSettingsForm initialResumeText={me.baseResumeText ?? ""} />
      <h2 className="mt-10 mb-4 text-xl font-semibold">Monitor de vagas</h2>
      <JobAlertsPanel
        initialTargetSkills={me.targetSkills}
        initialJobSearchKeywords={me.jobSearchKeywords ?? ""}
        initialJobSearchLocation={me.jobSearchLocation ?? ""}
        initialJobs={jobs}
      />
    </div>
  );
}
