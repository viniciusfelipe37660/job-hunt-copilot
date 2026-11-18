import { apiFetch } from "../api-client";
import type { CurrentUserDto, JobAlertSettingsDto } from "shared-types";

export function getMe(token: string | null) {
  return apiFetch<CurrentUserDto>("/users/me", token);
}

export function updateBaseResume(token: string | null, baseResumeText: string) {
  return apiFetch<CurrentUserDto>("/users/me/resume", token, {
    method: "PATCH",
    body: JSON.stringify({ baseResumeText }),
  });
}

export function updateJobAlertSettings(token: string | null, settings: JobAlertSettingsDto) {
  return apiFetch<CurrentUserDto>("/users/me/job-alert-settings", token, {
    method: "PATCH",
    body: JSON.stringify(settings),
  });
}
