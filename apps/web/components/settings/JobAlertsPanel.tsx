"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import type { DiscoveredJobDto } from "shared-types";
import { updateJobAlertSettings } from "@/lib/api/users";
import { getDiscoveredJobs, runJobAlertsNow } from "@/lib/api/job-alerts";

export function JobAlertsPanel({
  initialTargetSkills,
  initialJobSearchKeywords,
  initialJobSearchLocation,
  initialJobs,
}: {
  initialTargetSkills: string[];
  initialJobSearchKeywords: string;
  initialJobSearchLocation: string;
  initialJobs: DiscoveredJobDto[];
}) {
  const { getToken } = useAuth();
  const [skillsText, setSkillsText] = useState(initialTargetSkills.join(", "));
  const [keywords, setKeywords] = useState(initialJobSearchKeywords);
  const [location, setLocation] = useState(initialJobSearchLocation);
  const [jobs, setJobs] = useState(initialJobs);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [running, setRunning] = useState(false);
  const [runSummary, setRunSummary] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    try {
      const token = await getToken();
      const targetSkills = skillsText
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);
      await updateJobAlertSettings(token, {
        targetSkills,
        jobSearchKeywords: keywords || null,
        jobSearchLocation: location || null,
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  async function handleRunNow() {
    setRunning(true);
    setRunSummary(null);
    try {
      const token = await getToken();
      const result = await runJobAlertsNow(token);
      setRunSummary(`Verificado ${result.checked} vaga(s), ${result.newMatches} nova(s) correspondência(s).`);
      const updatedJobs = await getDiscoveredJobs(token);
      setJobs(updatedJobs);
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <label className="mb-1 block text-sm font-medium text-gray-700">
        Skills para monitorar (separadas por vírgula)
      </label>
      <input
        type="text"
        value={skillsText}
        onChange={(e) => {
          setSkillsText(e.target.value);
          setSaved(false);
        }}
        placeholder="React, Next.js, Node.js, Docker"
        className="w-full rounded border border-gray-300 p-2 text-sm"
      />

      <label className="mt-4 mb-1 block text-sm font-medium text-gray-700">
        Palavras-chave da vaga buscada
      </label>
      <p className="mb-2 text-xs text-gray-500">
        Use palavras-chave específicas, ex: &quot;desenvolvedor react node&quot;.
      </p>
      <input
        type="text"
        value={keywords}
        onChange={(e) => {
          setKeywords(e.target.value);
          setSaved(false);
        }}
        placeholder="desenvolvedor full stack"
        className="w-full rounded border border-gray-300 p-2 text-sm"
      />

      <label className="mt-4 mb-1 block text-sm font-medium text-gray-700">Região</label>
      <p className="mb-2 text-xs text-gray-500">
        Vagas presenciais/híbridas dessa região + vagas remotas de qualquer estado são buscadas automaticamente.
      </p>
      <input
        type="text"
        value={location}
        onChange={(e) => {
          setLocation(e.target.value);
          setSaved(false);
        }}
        placeholder="Vitória, ES"
        className="w-full rounded border border-gray-300 p-2 text-sm"
      />

      <div className="mt-3 flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded bg-black px-4 py-2 text-sm text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar"}
        </button>
        {saved && <span className="text-sm text-green-600">Salvo!</span>}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button
          onClick={handleRunNow}
          disabled={running}
          className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50"
        >
          {running ? "Verificando..." : "Rodar agora"}
        </button>
        {runSummary && <span className="text-sm text-gray-600">{runSummary}</span>}
      </div>

      <div className="mt-4">
        <h3 className="mb-2 text-sm font-medium text-gray-700">Vagas encontradas</h3>
        {jobs.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma vaga encontrada ainda.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {jobs.map((job) => (
              <li key={job.id} className="rounded border border-gray-200 p-3 text-sm">
                <a href={job.url} target="_blank" rel="noreferrer" className="font-medium text-blue-700">
                  {job.title}
                </a>
                {job.company && <span className="text-gray-500"> — {job.company}</span>}
                <span className="ml-2 text-xs text-gray-400">{Math.round(job.matchScore * 100)}% match</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
