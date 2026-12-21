"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Send } from "lucide-react";
import {
  LIMITS,
  WELCOME_AUTO_DELETE_MODES,
  WELCOME_DELAY_SECONDS,
  WELCOME_IGNORE_NEW_ACCOUNT_DAYS,
  WELCOME_MESSAGE_FORMATS,
  WELCOME_WAVE_MERGE_THRESHOLDS,
  type WelcomeLeaveBoostConfig,
  type WelcomeMessageFormat,
  type WelcomeModuleConfig,
} from "@ohnivo/shared";
import { Button } from "@/components/ui/button";
import { Alert, Card } from "@/components/ui/primitives";
import { Input, Label, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import type { GuildRole } from "@/lib/discord-roles";
import { moduleErrorKey } from "./module-errors";
import { ModuleSwitch } from "./module-switch";
import { WelcomePreview } from "./welcome-preview";

interface WelcomeSettingsFormProps {
  guildId: string;
  guildName: string;
  initialEnabled: boolean;
  initialConfig: WelcomeModuleConfig;
  channels: { id: string; name: string }[];
  channelsError: boolean;
  roles: GuildRole[];
  rolesError: boolean;
}

type WelcomeTab = "join" | "leave" | "boost";
type SectionKey = "leave" | "boost";

const TABS: WelcomeTab[] = ["join", "leave", "boost"];
const VARIABLES = ["user", "username", "server", "memberCount"] as const;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const AUTO_DELETE_OPTION_KEYS: Record<WelcomeModuleConfig["autoDelete"], string> = {
  off: "autoDeleteOff",
  on_new: "autoDeleteOnNew",
  "1h": "autoDelete1h",
  "24h": "autoDelete24h",
  "7d": "autoDelete7d",
};

function parseReactions(value: string): string[] {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const raw of value.split(",")) {
    const emoji = raw.trim().slice(0, 64);
    if (!emoji || seen.has(emoji)) continue;
    seen.add(emoji);
    items.push(emoji);
  }
  return items;
}

function roleColor(color: number): string {
  return color ? `#${color.toString(16).padStart(6, "0")}` : "transparent";
}

function ChannelSelect({
  id,
  label,
  value,
  onChange,
  channels,
  channelsError,
  placeholder,
  sameLabel,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  channels: { id: string; name: string }[];
  channelsError: boolean;
  placeholder?: string;
  sameLabel?: string;
  disabled?: boolean;
}) {
  const t = useTranslations("modules");
  const missingChannel = Boolean(value) && !channels.some((channel) => channel.id === value);

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      >
        {sameLabel !== undefined ? (
          <option value="">{sameLabel}</option>
        ) : (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {missingChannel ? <option value={value}>{t("welcome.channelDeleted")}</option> : null}
        {channels.map((channel) => (
          <option key={channel.id} value={channel.id}>
            {channel.name}
          </option>
        ))}
      </Select>
      {channelsError ? (
        <p className="mt-1.5 text-[13px] leading-relaxed text-amber-200">
          {t("welcome.channelsError")}
        </p>
      ) : channels.length === 0 ? (
        <p className="mt-1.5 text-[13px] leading-relaxed text-chalk-500">
          {t("welcome.channelEmpty")}
        </p>
      ) : null}
    </div>
  );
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

function VariableButtons({
  onInsert,
  disabled,
  children,
}: {
  onInsert: (variable: (typeof VARIABLES)[number]) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations("modules");
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label={t("welcome.variablesAria")}>
      {VARIABLES.map((variable) => {
        const token = `{${variable}}`;
        return (
          <button
            key={variable}
            type="button"
            disabled={disabled}
            onClick={() => onInsert(variable)}
            aria-label={t("welcome.insertVariableAria", { variable: token })}
            className="focus-ring inline-flex items-center rounded-control border border-white/[0.06] bg-white/[0.03] px-2.5 py-1 font-code text-[12px] text-chalk-300 transition-colors duration-150 hover:border-white/[0.10] hover:text-white disabled:opacity-50 motion-reduce:transition-none"
          >
            {token}
          </button>
        );
      })}
      {children}
    </div>
  );
}

export function WelcomeSettingsForm({
  guildId,
  guildName,
  initialEnabled,
  initialConfig,
  channels,
  channelsError,
  roles,
  rolesError,
}: WelcomeSettingsFormProps) {
  const t = useTranslations("modules");
  const tc = useTranslations("common");
  const router = useRouter();
  const [tab, setTab] = useState<WelcomeTab>("join");
  const [enabled, setEnabled] = useState(initialEnabled);
  const [config, setConfig] = useState<WelcomeModuleConfig>(initialConfig);
  const [reactionsText, setReactionsText] = useState(initialConfig.reactions.join(", "));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [testState, setTestState] = useState<"idle" | "pending" | "sent" | "error">("idle");
  const [testError, setTestError] = useState<string | null>(null);

  const reactionsTooMany = parseReactions(reactionsText).length > 5;
  const colorPickerValue = HEX_COLOR.test(config.color) ? config.color : "#8b5cf6";
  const joinChannelName = channels.find((channel) => channel.id === config.channelId)?.name ?? "";
  const selectedSectionChannelId =
    tab === "boost" ? config.boost.channelId : tab === "leave" ? config.leave.channelId : "";
  const sectionChannelName =
    channels.find((channel) => channel.id === (selectedSectionChannelId || config.channelId))?.name ??
    "";

  function update(patch: Partial<WelcomeModuleConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }));
    setSaved(false);
  }

  function updateSection(section: SectionKey, patch: Partial<WelcomeLeaveBoostConfig>) {
    setConfig((prev) =>
      section === "leave"
        ? { ...prev, leave: { ...prev.leave, ...patch } }
        : { ...prev, boost: { ...prev.boost, ...patch } },
    );
    setSaved(false);
  }

  function handleReactionsChange(value: string) {
    setReactionsText(value);
    const parsed = parseReactions(value);
    update({ reactions: parsed.slice(0, 5) });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reactionsTooMany) {
      setError(t("welcome.reactionsTooMany"));
      setSaved(false);
      return;
    }
    setPending(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch(`/api/guilds/${guildId}/modules/welcome`, {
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

  async function handleTestDm() {
    setTestState("pending");
    setTestError(null);
    try {
      const response = await fetch(`/api/guilds/${guildId}/modules/welcome/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: { code?: string; detail?: { reason?: string } };
      } | null;
      if (!response.ok) {
        const key = moduleErrorKey(data?.error?.code, data?.error?.detail?.reason);
        setTestState("error");
        setTestError(t(`errors.${key}`));
        return;
      }
      setTestState("sent");
    } catch {
      setTestState("error");
      setTestError(t("errors.unknown"));
    }
  }

  function insertIntoMessage(variable: (typeof VARIABLES)[number]) {
    update({ message: `${config.message}{${variable}}` });
  }

  function insertIntoDm(variable: (typeof VARIABLES)[number]) {
    update({ dmMessage: `${config.dmMessage}{${variable}}` });
  }

  function insertIntoSection(section: SectionKey, variable: (typeof VARIABLES)[number]) {
    updateSection(section, { message: `${config[section].message}{${variable}}` });
  }

  function selectFormat(format: WelcomeMessageFormat) {
    update({ format });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[15px] font-medium text-white">{t("welcome.enabledLabel")}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-chalk-400">
              {t("welcome.enabledHint")}
            </p>
          </div>
          <ModuleSwitch
            checked={enabled}
            onChange={(next) => {
              setEnabled(next);
              setSaved(false);
            }}
            disabled={pending}
            label={t("welcome.enabledLabel")}
          />
        </div>

        <div
          role="tablist"
          aria-label={t("welcome.tabsAria")}
          className="mt-5 inline-flex w-full max-w-md rounded-pill border border-white/[0.06] bg-white/[0.03] p-1"
        >
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`welcome-tab-${key}`}
              aria-selected={tab === key}
              aria-controls={`welcome-panel-${key}`}
              onClick={() => {
                setTab(key);
                setTestState("idle");
                setTestError(null);
              }}
              className={cn(
                "focus-ring inline-flex min-h-[44px] flex-1 items-center justify-center rounded-pill px-4 text-[13px] font-medium transition-colors duration-150 motion-reduce:transition-none",
                tab === key ? "bg-white/[0.08] text-white" : "text-chalk-400 hover:text-chalk",
              )}
            >
              {t(`welcome.tabs.${key}`)}
            </button>
          ))}
        </div>
      </Card>

      <div
        role="tabpanel"
        id={`welcome-panel-${tab}`}
        aria-labelledby={`welcome-tab-${tab}`}
      >
        {tab === "join" ? (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="space-y-3 xl:sticky xl:top-24 xl:self-start">
              <WelcomePreview
                kind="join"
                config={config}
                guildName={guildName}
                channelName={joinChannelName}
              />
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => void handleTestDm()}
                  disabled={testState === "pending" || pending}
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {testState === "pending" ? t("welcome.testDmPending") : t("welcome.testDm")}
                </Button>
                {testState === "sent" ? (
                  <p className="text-[13px] leading-relaxed text-spark-200" role="status">
                    {t("welcome.testDmSent")}
                  </p>
                ) : null}
                {testState === "error" && testError ? (
                  <p className="text-[13px] leading-relaxed text-amber-200" role="alert">
                    {testError}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-5">
              <Card className="space-y-5 p-5 sm:p-6">
                <h3 className="text-[15px] font-medium text-white">{t("welcome.basicTitle")}</h3>

                <ChannelSelect
                  id="welcome-channel"
                  label={t("welcome.channelLabel")}
                  value={config.channelId}
                  onChange={(value) => update({ channelId: value })}
                  channels={channels}
                  channelsError={channelsError}
                  placeholder={t("welcome.channelPlaceholder")}
                  disabled={pending}
                />

                <div>
                  <p id="welcome-format-label" className="mb-2 block text-[13px] text-chalk-400">
                    {t("welcome.formatLabel")}
                  </p>
                  <div
                    role="radiogroup"
                    aria-labelledby="welcome-format-label"
                    className="grid gap-2 sm:grid-cols-3"
                  >
                    {WELCOME_MESSAGE_FORMATS.map((format) => {
                      const active = config.format === format;
                      return (
                        <button
                          key={format}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={pending}
                          onClick={() => selectFormat(format)}
                          className={cn(
                            "focus-ring rounded-inner border p-3 text-left transition-colors duration-150 disabled:opacity-60 motion-reduce:transition-none",
                            active
                              ? "border-spark-500/40 bg-spark-500/10"
                              : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.10]",
                          )}
                        >
                          <span className="block text-[13px] font-medium text-white">
                            {t(`welcome.formats.${format}.label`)}
                          </span>
                          <span className="mt-1 block text-[12px] leading-snug text-chalk-400">
                            {t(`welcome.formats.${format}.hint`)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <Label htmlFor="welcome-message">
                    {config.format === "text"
                      ? t("welcome.messageLabel")
                      : config.format === "embed"
                        ? t("welcome.descriptionLabel")
                        : t("welcome.panelDescriptionLabel")}
                  </Label>
                  <Textarea
                    id="welcome-message"
                    rows={4}
                    value={config.message}
                    maxLength={LIMITS.maxModuleMessageLength}
                    onChange={(event) => update({ message: event.target.value })}
                    disabled={pending}
                    placeholder={t("welcome.messagePlaceholder")}
                  />
                  <VariableButtons onInsert={insertIntoMessage} disabled={pending} />
                  <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                    {t("welcome.messageHint")}
                  </p>
                </div>

                {config.format !== "text" ? (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="welcome-title">{t("welcome.titleLabel")}</Label>
                      <Input
                        id="welcome-title"
                        value={config.title}
                        maxLength={256}
                        onChange={(event) => update({ title: event.target.value })}
                        disabled={pending}
                        placeholder={t("welcome.titlePlaceholder")}
                      />
                    </div>
                    <div>
                      <Label htmlFor="welcome-color-hex">{t("welcome.colorLabel")}</Label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={t("welcome.colorLabel")}
                          value={colorPickerValue}
                          onChange={(event) => update({ color: event.target.value })}
                          disabled={pending}
                          className="focus-ring h-11 w-12 shrink-0 cursor-pointer rounded-control border border-white/[0.06] bg-white/[0.03] p-1 disabled:opacity-60"
                        />
                        <Input
                          id="welcome-color-hex"
                          value={config.color}
                          maxLength={7}
                          onChange={(event) => update({ color: event.target.value })}
                          disabled={pending}
                          aria-label={t("welcome.colorHexLabel")}
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="welcome-image">{t("welcome.imageLabel")}</Label>
                      <Input
                        id="welcome-image"
                        type="url"
                        inputMode="url"
                        value={config.imageUrl}
                        maxLength={500}
                        onChange={(event) => update({ imageUrl: event.target.value })}
                        disabled={pending}
                        placeholder={t("welcome.imagePlaceholder")}
                      />
                    </div>
                    {config.format === "panel" ? (
                      <>
                        <div>
                          <Label htmlFor="welcome-thumbnail">{t("welcome.thumbnailLabel")}</Label>
                          <Input
                            id="welcome-thumbnail"
                            type="url"
                            inputMode="url"
                            value={config.thumbnailUrl}
                            maxLength={500}
                            onChange={(event) => update({ thumbnailUrl: event.target.value })}
                            disabled={pending}
                            placeholder={t("welcome.imagePlaceholder")}
                          />
                        </div>
                        <div>
                          <Label htmlFor="welcome-footer">{t("welcome.footerLabel")}</Label>
                          <Input
                            id="welcome-footer"
                            value={config.footer}
                            maxLength={2048}
                            onChange={(event) => update({ footer: event.target.value })}
                            disabled={pending}
                            placeholder={t("welcome.footerPlaceholder")}
                          />
                        </div>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </Card>

              <Card className="space-y-5 p-5 sm:p-6">
                <h3 className="text-[15px] font-medium text-white">{t("welcome.timingTitle")}</h3>
                <div>
                  <Label htmlFor="welcome-delay">{t("welcome.delayLabel")}</Label>
                  <Select
                    id="welcome-delay"
                    value={String(config.delaySeconds)}
                    onChange={(event) =>
                      update({
                        delaySeconds: Number(event.target.value) as WelcomeModuleConfig["delaySeconds"],
                      })
                    }
                    disabled={pending}
                  >
                    {WELCOME_DELAY_SECONDS.map((seconds) => (
                      <option key={seconds} value={seconds}>
                        {t(`welcome.delayOptions.delay${seconds}`)}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                    {t("welcome.delayHint")}
                  </p>
                </div>
                <div>
                  <Label htmlFor="welcome-wave">{t("welcome.waveLabel")}</Label>
                  <Select
                    id="welcome-wave"
                    value={String(config.waveMergeThreshold)}
                    onChange={(event) =>
                      update({
                        waveMergeThreshold: Number(
                          event.target.value,
                        ) as WelcomeModuleConfig["waveMergeThreshold"],
                      })
                    }
                    disabled={pending}
                  >
                    {WELCOME_WAVE_MERGE_THRESHOLDS.map((threshold) => (
                      <option key={threshold} value={threshold}>
                        {t(`welcome.waveOptions.wave${threshold}`)}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                    {t("welcome.waveHint")}
                  </p>
                </div>
              </Card>

              <Card className="space-y-5 p-5 sm:p-6">
                <h3 className="text-[15px] font-medium text-white">{t("welcome.whoTitle")}</h3>
                <div>
                  <Label htmlFor="welcome-ignore-new">{t("welcome.ignoreNewLabel")}</Label>
                  <Select
                    id="welcome-ignore-new"
                    value={String(config.ignoreNewAccountsDays)}
                    onChange={(event) =>
                      update({
                        ignoreNewAccountsDays: Number(
                          event.target.value,
                        ) as WelcomeModuleConfig["ignoreNewAccountsDays"],
                      })
                    }
                    disabled={pending}
                  >
                    {WELCOME_IGNORE_NEW_ACCOUNT_DAYS.map((days) => (
                      <option key={days} value={days}>
                        {t(`welcome.ignoreOptions.ignore${days}`)}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                    {t("welcome.ignoreNewHint")}
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <p className="text-[13px] text-chalk-400">{t("welcome.rolesLabel")}</p>
                    <span className="text-[12px] text-chalk-500">
                      {t("welcome.rolesSelected", { count: config.roleIds.length })}
                    </span>
                  </div>
                  <p className="mb-3 text-[12px] leading-relaxed text-chalk-500">
                    {t("welcome.rolesHint")}
                  </p>
                  {rolesError ? (
                    <p className="text-[13px] leading-relaxed text-amber-200">
                      {t("welcome.rolesError")}
                    </p>
                  ) : roles.length === 0 ? (
                    <p className="text-[13px] leading-relaxed text-chalk-500">
                      {t("welcome.rolesEmpty")}
                    </p>
                  ) : (
                    <fieldset>
                      <legend className="sr-only">{t("welcome.rolesLabel")}</legend>
                      <div className="max-h-60 space-y-1 overflow-y-auto rounded-inner border border-white/[0.06] bg-white/[0.02] p-1.5">
                        {roles.map((role) => {
                          const checked = config.roleIds.includes(role.id);
                          const atLimit = !checked && config.roleIds.length >= 10;
                          return (
                            <label
                              key={role.id}
                              className={cn(
                                "flex min-h-[44px] items-center gap-3 rounded-control px-3 py-2 transition-colors duration-150 motion-reduce:transition-none",
                                atLimit
                                  ? "cursor-not-allowed opacity-50"
                                  : "cursor-pointer hover:bg-white/[0.03]",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={pending || atLimit}
                                onChange={(event) => {
                                  const next = event.target.checked
                                    ? [...config.roleIds, role.id]
                                    : config.roleIds.filter((id) => id !== role.id);
                                  update({ roleIds: next.slice(0, 10) });
                                }}
                                className="h-4 w-4 shrink-0 accent-spark-500"
                              />
                              <span
                                aria-hidden="true"
                                className="h-2.5 w-2.5 shrink-0 rounded-pill border border-white/[0.10]"
                                style={{ backgroundColor: roleColor(role.color) }}
                              />
                              <span className="truncate text-[14px] text-chalk-300">{role.name}</span>
                            </label>
                          );
                        })}
                      </div>
                      {config.roleIds.length >= 10 ? (
                        <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                          {t("welcome.rolesLimit")}
                        </p>
                      ) : null}
                    </fieldset>
                  )}
                </div>

                <ToggleRow
                  title={t("welcome.dmLabel")}
                  hint={t("welcome.dmHint")}
                  checked={config.dmEnabled}
                  onChange={(next) => update({ dmEnabled: next })}
                  disabled={pending}
                />

                {config.dmEnabled ? (
                  <div>
                    <Label htmlFor="welcome-dm-message">{t("welcome.dmMessageLabel")}</Label>
                    <Textarea
                      id="welcome-dm-message"
                      rows={3}
                      value={config.dmMessage}
                      maxLength={LIMITS.maxModuleMessageLength}
                      onChange={(event) => update({ dmMessage: event.target.value })}
                      disabled={pending}
                      placeholder={t("welcome.dmMessagePlaceholder")}
                    />
                    <VariableButtons onInsert={insertIntoDm} disabled={pending} />
                    <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                      {t("welcome.dmMessageHint")}
                    </p>
                  </div>
                ) : null}
              </Card>

              <Card className="space-y-5 p-5 sm:p-6">
                <h3 className="text-[15px] font-medium text-white">{t("welcome.afterTitle")}</h3>
                <ToggleRow
                  title={t("welcome.sayHiLabel")}
                  hint={t("welcome.sayHiHint")}
                  checked={config.buttonSayHi}
                  onChange={(next) => update({ buttonSayHi: next })}
                  disabled={pending}
                />
                <div>
                  <Label htmlFor="welcome-reactions">{t("welcome.reactionsLabel")}</Label>
                  <Input
                    id="welcome-reactions"
                    value={reactionsText}
                    onChange={(event) => handleReactionsChange(event.target.value)}
                    disabled={pending}
                    placeholder={t("welcome.reactionsPlaceholder")}
                  />
                  {reactionsTooMany ? (
                    <p className="mt-1.5 text-[12px] leading-relaxed text-amber-200" role="alert">
                      {t("welcome.reactionsTooMany")}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                      {t("welcome.reactionsHint")}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="welcome-autodelete">{t("welcome.autoDeleteLabel")}</Label>
                  <Select
                    id="welcome-autodelete"
                    value={config.autoDelete}
                    onChange={(event) =>
                      update({
                        autoDelete: event.target.value as WelcomeModuleConfig["autoDelete"],
                      })
                    }
                    disabled={pending}
                  >
                    {WELCOME_AUTO_DELETE_MODES.map((mode) => (
                      <option key={mode} value={mode}>
                        {t(`welcome.autoDeleteOptions.${AUTO_DELETE_OPTION_KEYS[mode]}`)}
                      </option>
                    ))}
                  </Select>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                    {t("welcome.autoDeleteHint")}
                  </p>
                </div>
              </Card>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="xl:sticky xl:top-24 xl:self-start">
              <WelcomePreview
                kind={tab}
                config={config}
                guildName={guildName}
                channelName={sectionChannelName}
              />
            </div>
            <Card className="space-y-5 p-5 sm:p-6">
              <ToggleRow
                title={t(`welcome.${tab}.enabledLabel`)}
                hint={t(`welcome.${tab}.enabledHint`)}
                checked={config[tab].enabled}
                onChange={(next) => updateSection(tab, { enabled: next })}
                disabled={pending}
              />
              <ChannelSelect
                id={`welcome-${tab}-channel`}
                label={t(`welcome.${tab}.channelLabel`)}
                value={config[tab].channelId}
                onChange={(value) => updateSection(tab, { channelId: value })}
                channels={channels}
                channelsError={channelsError}
                sameLabel={t(`welcome.${tab}.channelSame`)}
                disabled={pending}
              />
              <div>
                <Label htmlFor={`welcome-${tab}-message`}>
                  {t(`welcome.${tab}.messageLabel`)}
                </Label>
                <Textarea
                  id={`welcome-${tab}-message`}
                  rows={4}
                  value={config[tab].message}
                  maxLength={LIMITS.maxModuleMessageLength}
                  onChange={(event) => updateSection(tab, { message: event.target.value })}
                  disabled={pending}
                  placeholder={t(`welcome.${tab}.messagePlaceholder`)}
                />
                <VariableButtons
                  onInsert={(variable) => insertIntoSection(tab, variable)}
                  disabled={pending}
                />
                <p className="mt-1.5 text-[12px] leading-relaxed text-chalk-500">
                  {t(`welcome.${tab}.messageHint`)}
                </p>
              </div>
            </Card>
          </div>
        )}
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
