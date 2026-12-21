"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  MODERATION_CAPS_MIN_LENGTH,
  MODERATION_CAPS_PERCENT,
  MODERATION_MAX_DOMAINS,
  MODERATION_MAX_EXEMPT,
  MODERATION_MAX_MENTIONS,
  MODERATION_MAX_WORDS,
  MODERATION_SPAM_MAX_MESSAGES,
  MODERATION_SPAM_WINDOW_SECONDS,
  MODERATION_TIMEOUT_SECONDS,
  type ModerationModuleConfig,
} from "@ohnivo/shared";
import { Button } from "@/components/ui/button";
import { Alert, Card } from "@/components/ui/primitives";
import { Label, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { GuildRole } from "@/lib/discord-roles";
import { moduleErrorKey } from "./module-errors";
import { ModerationPreview } from "./moderation-preview";
import { ModuleSwitch } from "./module-switch";

interface ModerationSettingsFormProps {
  guildId: string;
  initialEnabled: boolean;
  initialConfig: ModerationModuleConfig;
  channels: { id: string; name: string }[];
  channelsError: boolean;
  roles: GuildRole[];
  rolesError: boolean;
}

type ModerationTab = "filters" | "actions" | "exceptions";
const TABS: ModerationTab[] = ["filters", "actions", "exceptions"];

function parseWords(value: string): string[] {
  const seen = new Set<string>();
  const words: string[] = [];
  for (const raw of value.split(/\r?\n/)) {
    const word = raw.trim();
    if (!word) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    words.push(word);
  }
  return words;
}

function parseDomains(value: string): string[] {
  const seen = new Set<string>();
  const domains: string[] = [];
  for (const raw of value.split(/[\s,]+/)) {
    const domain = raw.trim().toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
    if (!domain || seen.has(domain)) continue;
    seen.add(domain);
    domains.push(domain);
  }
  return domains;
}

function roleColor(color: number): string {
  return color ? `#${color.toString(16).padStart(6, "0")}` : "transparent";
}

function ToggleRow({
  title,
  hint,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-inner border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="min-w-0">
        <p className="text-[14px] font-medium text-white">{title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-chalk-400">{hint}</p>
      </div>
      <ModuleSwitch checked={checked} onChange={onChange} disabled={disabled} label={title} />
    </div>
  );
}

interface ChecklistItem {
  id: string;
  name: string;
  color?: number;
}

function Checklist({
  legend,
  items,
  selectedIds,
  max,
  onChange,
  disabled,
  emptyText,
  errorText,
  error,
  limitText,
}: {
  legend: string;
  items: ChecklistItem[];
  selectedIds: string[];
  max: number;
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  emptyText: string;
  errorText: string;
  error: boolean;
  limitText: string;
}) {
  if (error) {
    return <p className="text-[13px] leading-relaxed text-amber-200">{errorText}</p>;
  }
  if (items.length === 0) {
    return <p className="text-[13px] leading-relaxed text-chalk-500">{emptyText}</p>;
  }
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="max-h-60 space-y-1 overflow-y-auto rounded-inner border border-white/[0.06] bg-white/[0.02] p-1.5">
        {items.map((item) => {
          const checked = selectedIds.includes(item.id);
          const atLimit = !checked && selectedIds.length >= max;
          return (
            <label
              key={item.id}
              className={cn(
                "flex min-h-[44px] items-center gap-3 rounded-control px-3 py-2 transition-colors duration-150 motion-reduce:transition-none",
                atLimit ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-white/[0.03]",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled || atLimit}
                onChange={(event) => {
                  const next = event.target.checked
                    ? [...selectedIds, item.id]
                    : selectedIds.filter((id) => id !== item.id);
                  onChange(next.slice(0, max));
                }}
                className="h-4 w-4 shrink-0 accent-spark-500"
              />
              {item.color !== undefined ? (
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-pill border border-white/[0.10]"
                  style={{ backgroundColor: roleColor(item.color) }}
                />
              ) : null}
              <span className="truncate text-[14px] text-chalk-300">{item.name}</span>
            </label>
          );
        })}
      </div>
      {selectedIds.length >= max ? (
        <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">{limitText}</p>
      ) : null}
    </fieldset>
  );
}

function LogChannelSelect({
  id,
  value,
  onChange,
  channels,
  channelsError,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  channels: { id: string; name: string }[];
  channelsError: boolean;
  disabled?: boolean;
}) {
  const t = useTranslations("modules.moderation");
  const missing = Boolean(value) && !channels.some((channel) => channel.id === value);
  return (
    <div>
      <Label htmlFor={id}>{t("logLabel")}</Label>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      >
        <option value="">{t("logNone")}</option>
        {missing ? <option value={value}>{t("logDeleted")}</option> : null}
        {channels.map((channel) => (
          <option key={channel.id} value={channel.id}>
            {channel.name}
          </option>
        ))}
      </Select>
      {channelsError ? (
        <p className="mt-1.5 text-[13px] leading-relaxed text-amber-200">
          {t("exemptChannelsError")}
        </p>
      ) : channels.length === 0 ? (
        <p className="mt-1.5 text-[13px] leading-relaxed text-chalk-500">
          {t("exemptChannelsEmpty")}
        </p>
      ) : null}
    </div>
  );
}

export function ModerationSettingsForm({
  guildId,
  initialEnabled,
  initialConfig,
  channels,
  channelsError,
  roles,
  rolesError,
}: ModerationSettingsFormProps) {
  const t = useTranslations("modules");
  const tc = useTranslations("common");
  const router = useRouter();
  const [tab, setTab] = useState<ModerationTab>("filters");
  const [enabled, setEnabled] = useState(initialEnabled);
  const [config, setConfig] = useState<ModerationModuleConfig>(initialConfig);
  const [wordsText, setWordsText] = useState(initialConfig.badWords.join("\n"));
  const [domainsText, setDomainsText] = useState(initialConfig.allowDomains.join("\n"));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const words = parseWords(wordsText);
  const domains = parseDomains(domainsText);
  const wordsTooMany = words.length > MODERATION_MAX_WORDS;
  const domainsTooMany = domains.length > MODERATION_MAX_DOMAINS;
  const logChannelName = channels.find((channel) => channel.id === config.logChannelId)?.name ?? "";

  function update(patch: Partial<ModerationModuleConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }));
    setSaved(false);
  }

  function handleWordsChange(value: string) {
    setWordsText(value);
    update({ badWords: parseWords(value) });
  }

  function handleDomainsChange(value: string) {
    setDomainsText(value);
    update({ allowDomains: parseDomains(value) });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (wordsTooMany) {
      setError(t("moderation.wordsTooMany"));
      setSaved(false);
      return;
    }
    if (domainsTooMany) {
      setError(t("moderation.domainsTooMany"));
      setSaved(false);
      return;
    }
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch(`/api/guilds/${guildId}/modules/moderation`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, config }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: { code?: string; detail?: { reason?: string } };
      } | null;
      if (!response.ok) {
        const key = moduleErrorKey(data?.error?.code, data?.error?.detail?.reason);
        setError(t(`errors.${key}`));
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("errors.unknown"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[15px] font-medium text-white">{t("moderation.enabledLabel")}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-chalk-400">
              {t("moderation.enabledHint")}
            </p>
          </div>
          <ModuleSwitch
            checked={enabled}
            onChange={(next) => {
              setEnabled(next);
              setSaved(false);
            }}
            disabled={pending}
            label={t("moderation.enabledLabel")}
          />
        </div>

        <div
          role="tablist"
          aria-label={t("moderation.tabsAria")}
          className="mt-5 inline-flex w-full max-w-md rounded-pill border border-white/[0.06] bg-white/[0.03] p-1"
        >
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`moderation-tab-${key}`}
              aria-selected={tab === key}
              aria-controls={`moderation-panel-${key}`}
              onClick={() => setTab(key)}
              className={cn(
                "focus-ring inline-flex min-h-[44px] flex-1 items-center justify-center rounded-pill px-4 text-[13px] font-medium transition-colors duration-150 motion-reduce:transition-none",
                tab === key ? "bg-white/[0.08] text-white" : "text-chalk-400 hover:text-chalk",
              )}
            >
              {t(`moderation.tabs.${key}`)}
            </button>
          ))}
        </div>
      </Card>

      <div
        role="tabpanel"
        id={`moderation-panel-${tab}`}
        aria-labelledby={`moderation-tab-${tab}`}
      >
        <div className="grid gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="xl:sticky xl:top-24 xl:self-start">
            <ModerationPreview config={config} logChannelName={logChannelName} />
          </div>

          <div className="space-y-5">
            {tab === "filters" ? (
              <>
                <Card className="space-y-5 p-5 sm:p-6">
                  <h3 className="text-[15px] font-medium text-white">
                    {t("moderation.badWordsTitle")}
                  </h3>
                  <ToggleRow
                    title={t("moderation.badWordsLabel")}
                    hint={t("moderation.badWordsHint")}
                    checked={config.badWordsEnabled}
                    onChange={(next) => update({ badWordsEnabled: next })}
                    disabled={pending}
                  />
                  {config.badWordsEnabled ? (
                    <div>
                      <Label htmlFor="moderation-words">{t("moderation.wordsLabel")}</Label>
                      <Textarea
                        id="moderation-words"
                        rows={5}
                        value={wordsText}
                        onChange={(event) => handleWordsChange(event.target.value)}
                        disabled={pending}
                        placeholder={t("moderation.wordsPlaceholder")}
                      />
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] leading-relaxed text-chalk-500">
                          {t("moderation.wordsHint")}
                        </p>
                        <p
                          className={cn(
                            "text-[12px]",
                            wordsTooMany ? "text-amber-200" : "text-chalk-500",
                          )}
                        >
                          {t("moderation.wordsCount", { count: words.length })}
                        </p>
                      </div>
                      {wordsTooMany ? (
                        <p className="mt-1.5 text-[12px] leading-relaxed text-amber-200" role="alert">
                          {t("moderation.wordsTooMany")}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </Card>

                <Card className="space-y-5 p-5 sm:p-6">
                  <h3 className="text-[15px] font-medium text-white">
                    {t("moderation.linksTitle")}
                  </h3>
                  <ToggleRow
                    title={t("moderation.linksLabel")}
                    hint={t("moderation.linksHint")}
                    checked={config.linksEnabled}
                    onChange={(next) => update({ linksEnabled: next })}
                    disabled={pending}
                  />
                  {config.linksEnabled ? (
                    <div>
                      <Label htmlFor="moderation-domains">{t("moderation.domainsLabel")}</Label>
                      <Textarea
                        id="moderation-domains"
                        rows={3}
                        value={domainsText}
                        onChange={(event) => handleDomainsChange(event.target.value)}
                        disabled={pending}
                        placeholder={t("moderation.domainsPlaceholder")}
                      />
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] leading-relaxed text-chalk-500">
                          {t("moderation.domainsHint")}
                        </p>
                        <p
                          className={cn(
                            "text-[12px]",
                            domainsTooMany ? "text-amber-200" : "text-chalk-500",
                          )}
                        >
                          {t("moderation.domainsCount", { count: domains.length })}
                        </p>
                      </div>
                      {domainsTooMany ? (
                        <p className="mt-1.5 text-[12px] leading-relaxed text-amber-200" role="alert">
                          {t("moderation.domainsTooMany")}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="border-t border-white/[0.06] pt-5">
                    <ToggleRow
                      title={t("moderation.invitesLabel")}
                      hint={t("moderation.invitesHint")}
                      checked={config.invitesEnabled}
                      onChange={(next) => update({ invitesEnabled: next })}
                      disabled={pending}
                    />
                  </div>
                </Card>

                <Card className="space-y-5 p-5 sm:p-6">
                  <h3 className="text-[15px] font-medium text-white">
                    {t("moderation.spamTitle")}
                  </h3>
                  <ToggleRow
                    title={t("moderation.spamLabel")}
                    hint={t("moderation.spamHint")}
                    checked={config.spamEnabled}
                    onChange={(next) => update({ spamEnabled: next })}
                    disabled={pending}
                  />
                  {config.spamEnabled ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="moderation-spam-max">{t("moderation.spamMaxLabel")}</Label>
                        <Select
                          id="moderation-spam-max"
                          value={String(config.spamMaxMessages)}
                          onChange={(event) =>
                            update({
                              spamMaxMessages: Number(
                                event.target.value,
                              ) as ModerationModuleConfig["spamMaxMessages"],
                            })
                          }
                          disabled={pending}
                        >
                          {MODERATION_SPAM_MAX_MESSAGES.map((count) => (
                            <option key={count} value={count}>
                              {t(`moderation.spamMaxOptions.max${count}`)}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="moderation-spam-window">
                          {t("moderation.spamWindowLabel")}
                        </Label>
                        <Select
                          id="moderation-spam-window"
                          value={String(config.spamWindowSeconds)}
                          onChange={(event) =>
                            update({
                              spamWindowSeconds: Number(
                                event.target.value,
                              ) as ModerationModuleConfig["spamWindowSeconds"],
                            })
                          }
                          disabled={pending}
                        >
                          {MODERATION_SPAM_WINDOW_SECONDS.map((seconds) => (
                            <option key={seconds} value={seconds}>
                              {t(`moderation.spamWindowOptions.window${seconds}`)}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  ) : null}
                </Card>

                <Card className="space-y-5 p-5 sm:p-6">
                  <h3 className="text-[15px] font-medium text-white">
                    {t("moderation.capsTitle")}
                  </h3>
                  <ToggleRow
                    title={t("moderation.capsLabel")}
                    hint={t("moderation.capsHint")}
                    checked={config.capsEnabled}
                    onChange={(next) => update({ capsEnabled: next })}
                    disabled={pending}
                  />
                  {config.capsEnabled ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="moderation-caps-percent">
                          {t("moderation.capsPercentLabel")}
                        </Label>
                        <Select
                          id="moderation-caps-percent"
                          value={String(config.capsPercent)}
                          onChange={(event) =>
                            update({
                              capsPercent: Number(
                                event.target.value,
                              ) as ModerationModuleConfig["capsPercent"],
                            })
                          }
                          disabled={pending}
                        >
                          {MODERATION_CAPS_PERCENT.map((percent) => (
                            <option key={percent} value={percent}>
                              {t(`moderation.capsPercentOptions.caps${percent}`)}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="moderation-caps-min">
                          {t("moderation.capsMinLengthLabel")}
                        </Label>
                        <Select
                          id="moderation-caps-min"
                          value={String(config.capsMinLength)}
                          onChange={(event) =>
                            update({
                              capsMinLength: Number(
                                event.target.value,
                              ) as ModerationModuleConfig["capsMinLength"],
                            })
                          }
                          disabled={pending}
                        >
                          {MODERATION_CAPS_MIN_LENGTH.map((length) => (
                            <option key={length} value={length}>
                              {t(`moderation.capsMinLengthOptions.chars${length}`)}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>
                  ) : null}
                </Card>

                <Card className="space-y-5 p-5 sm:p-6">
                  <h3 className="text-[15px] font-medium text-white">
                    {t("moderation.mentionsTitle")}
                  </h3>
                  <ToggleRow
                    title={t("moderation.mentionsLabel")}
                    hint={t("moderation.mentionsHint")}
                    checked={config.mentionsEnabled}
                    onChange={(next) => update({ mentionsEnabled: next })}
                    disabled={pending}
                  />
                  {config.mentionsEnabled ? (
                    <div>
                      <Label htmlFor="moderation-max-mentions">
                        {t("moderation.maxMentionsLabel")}
                      </Label>
                      <Select
                        id="moderation-max-mentions"
                        value={String(config.maxMentions)}
                        onChange={(event) =>
                          update({
                            maxMentions: Number(
                              event.target.value,
                            ) as ModerationModuleConfig["maxMentions"],
                          })
                        }
                        disabled={pending}
                      >
                        {MODERATION_MAX_MENTIONS.map((count) => (
                          <option key={count} value={count}>
                            {t(`moderation.maxMentionsOptions.mentions${count}`)}
                          </option>
                        ))}
                      </Select>
                    </div>
                  ) : null}
                </Card>
              </>
            ) : null}

            {tab === "actions" ? (
              <Card className="space-y-5 p-5 sm:p-6">
                <div>
                  <h3 className="text-[15px] font-medium text-white">
                    {t("moderation.actionsTitle")}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-chalk-400">
                    {t("moderation.actionsLead")}
                  </p>
                </div>

                <div>
                  <Label htmlFor="moderation-timeout">{t("moderation.timeoutLabel")}</Label>
                  <Select
                    id="moderation-timeout"
                    value={String(config.timeoutSeconds)}
                    onChange={(event) =>
                      update({
                        timeoutSeconds: Number(
                          event.target.value,
                        ) as ModerationModuleConfig["timeoutSeconds"],
                      })
                    }
                    disabled={pending}
                  >
                    {MODERATION_TIMEOUT_SECONDS.map((seconds) => (
                      <option key={seconds} value={seconds}>
                        {t(`moderation.timeoutOptions.timeout${seconds}`)}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                    {t("moderation.timeoutHint")}
                  </p>
                </div>

                <ToggleRow
                  title={t("moderation.notifyLabel")}
                  hint={t("moderation.notifyHint")}
                  checked={config.notifyUser}
                  onChange={(next) => update({ notifyUser: next })}
                  disabled={pending}
                />

                <div>
                  <LogChannelSelect
                    id="moderation-log-channel"
                    value={config.logChannelId}
                    onChange={(value) => update({ logChannelId: value })}
                    channels={channels}
                    channelsError={channelsError}
                    disabled={pending}
                  />
                  <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                    {t("moderation.logHint")}
                  </p>
                </div>
              </Card>
            ) : null}

            {tab === "exceptions" ? (
              <Card className="space-y-5 p-5 sm:p-6">
                <div>
                  <h3 className="text-[15px] font-medium text-white">
                    {t("moderation.exceptionsTitle")}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-chalk-400">
                    {t("moderation.exceptionsLead")}
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-[13px] text-chalk-400">
                      {t("moderation.exemptRolesLabel")}
                    </p>
                    <span className="text-[12px] text-chalk-500">
                      {t("moderation.exemptSelected", { count: config.exemptRoleIds.length })}
                    </span>
                  </div>
                  <p className="mb-3 text-[12px] leading-relaxed text-chalk-500">
                    {t("moderation.exemptRolesHint")}
                  </p>
                  <Checklist
                    legend={t("moderation.exemptRolesLabel")}
                    items={roles}
                    selectedIds={config.exemptRoleIds}
                    max={MODERATION_MAX_EXEMPT}
                    onChange={(ids) => update({ exemptRoleIds: ids })}
                    disabled={pending}
                    emptyText={t("moderation.exemptRolesEmpty")}
                    errorText={t("moderation.exemptRolesError")}
                    error={rolesError}
                    limitText={t("moderation.exemptLimit", { max: MODERATION_MAX_EXEMPT })}
                  />
                </div>

                <div className="border-t border-white/[0.06] pt-5">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-[13px] text-chalk-400">
                      {t("moderation.exemptChannelsLabel")}
                    </p>
                    <span className="text-[12px] text-chalk-500">
                      {t("moderation.exemptSelected", { count: config.exemptChannelIds.length })}
                    </span>
                  </div>
                  <p className="mb-3 text-[12px] leading-relaxed text-chalk-500">
                    {t("moderation.exemptChannelsHint")}
                  </p>
                  <Checklist
                    legend={t("moderation.exemptChannelsLabel")}
                    items={channels}
                    selectedIds={config.exemptChannelIds}
                    max={MODERATION_MAX_EXEMPT}
                    onChange={(ids) => update({ exemptChannelIds: ids })}
                    disabled={pending}
                    emptyText={t("moderation.exemptChannelsEmpty")}
                    errorText={t("moderation.exemptChannelsError")}
                    error={channelsError}
                    limitText={t("moderation.exemptLimit", { max: MODERATION_MAX_EXEMPT })}
                  />
                </div>
              </Card>
            ) : null}
          </div>
        </div>
      </div>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? tc("saving") : t("save")}
          </Button>
        </div>
        {error ? (
          <div className="mt-4">
            <Alert variant="warning">{error}</Alert>
          </div>
        ) : null}
        {saved ? (
          <div className="mt-4">
            <Alert variant="success">{t("saved")}</Alert>
          </div>
        ) : null}
      </Card>
    </form>
  );
}
