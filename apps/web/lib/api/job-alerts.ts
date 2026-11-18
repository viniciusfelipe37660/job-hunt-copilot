import { apiFetch } from "../api-client";
import type { DiscoveredJobDto, RunJobAlertsResultDto } from "shared-types";

export function getDiscoveredJobs(token: string | null) {
  return apiFetch<DiscoveredJobDto[]>("/job-alerts", token);
}

export function runJobAlertsNow(token: string | null) {
  return apiFetch<RunJobAlertsResultDto>("/job-alerts/run", token, { method: "POST" });
}
