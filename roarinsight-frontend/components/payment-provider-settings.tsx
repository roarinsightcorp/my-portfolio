"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin-api";

type CredentialField = {
  key: string;
  label: string;
  configured: boolean;
};

type ProviderSetting = {
  provider: string;
  label: string;
  enabled: boolean;
  isDefault: boolean;
  configured: boolean;
  credentials: CredentialField[];
  configuration: Record<string, string>;
};

type ProviderDraft = {
  enabled: boolean;
  isDefault: boolean;
  credentials: Record<string, string>;
  configuration: Record<string, string>;
};

export function PaymentProviderSettings() {
  const [settings, setSettings] = useState<ProviderSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingProvider, setSavingProvider] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSettings(
        await adminRequest<ProviderSetting[]>("commerce/management/payment-providers"),
      );
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Payment settings could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function saveSetting(provider: string, draft: ProviderDraft) {
    setSavingProvider(provider);
    setError("");
    setNotice("");
    try {
      const updated = await adminRequest<ProviderSetting[]>(
        "commerce/management/payment-providers",
        {
          method: "PATCH",
          body: JSON.stringify({ provider, ...draft }),
        },
      );
      setSettings(updated);
      setNotice(`${settings.find((setting) => setting.provider === provider)?.label ?? provider} settings saved.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Payment settings could not be saved.");
    } finally {
      setSavingProvider("");
    }
  }

  return (
    <div className="admin-view">
      <div className="admin-section-heading">
        <h2>Payment providers</h2>
        <span>Enable the gateways customers can use for invoices.</span>
      </div>
      <p className="admin-footnote">
        API credentials are encrypted before storage and are never returned to this screen.
        Set <code>PAYMENT_CONFIG_ENCRYPTION_KEY</code> on the backend before saving credentials.
      </p>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}
      {loading ? (
        <div className="admin-empty">Loading payment providers…</div>
      ) : (
        <div className="gateway-settings-grid">
          {settings.map((setting) => (
            <GatewaySettingsCard
              key={setting.provider}
              setting={setting}
              saving={savingProvider === setting.provider}
              onSave={(draft) => void saveSetting(setting.provider, draft)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function GatewaySettingsCard({
  setting,
  saving,
  onSave,
}: {
  setting: ProviderSetting;
  saving: boolean;
  onSave: (draft: ProviderDraft) => void;
}) {
  const [enabled, setEnabled] = useState(setting.enabled);
  const [isDefault, setIsDefault] = useState(setting.isDefault);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [configuration, setConfiguration] = useState<Record<string, string>>(
    setting.configuration ?? {},
  );

  useEffect(() => {
    setEnabled(setting.enabled);
    setIsDefault(setting.isDefault);
    setCredentials({});
    setConfiguration(setting.configuration ?? {});
  }, [setting]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({ enabled, isDefault: enabled && isDefault, credentials, configuration });
  }

  return (
    <form className="gateway-settings-card" onSubmit={submit}>
      <div className="gateway-settings-heading">
        <div>
          <h3>{setting.label}</h3>
          <span className={setting.configured ? "gateway-configured" : "gateway-unconfigured"}>
            {setting.configured ? "Credentials configured" : "Needs credentials"}
          </span>
        </div>
        <label className="gateway-toggle">
          <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
          <span>Enabled</span>
        </label>
      </div>
      {setting.credentials.map((field) => (
        <label className="catalog-field" key={field.key}>
          {field.label}
          <input
            type={["publicKey", "clientId", "merchantId"].includes(field.key) ? "text" : "password"}
            autoComplete="new-password"
            value={credentials[field.key] ?? ""}
            onChange={(event) => setCredentials({ ...credentials, [field.key]: event.target.value })}
            placeholder={field.configured ? "Configured; leave blank to keep current value" : "Enter credential"}
          />
        </label>
      ))}
      {setting.provider === "PAYPAL" && (
        <>
          <label className="catalog-field">
            PayPal environment
            <select
              value={configuration.mode ?? "live"}
              onChange={(event) => setConfiguration({ ...configuration, mode: event.target.value })}
            >
              <option value="live">Live</option>
              <option value="sandbox">Sandbox</option>
            </select>
          </label>
          <label className="catalog-field">
            PayPal Webhook ID
            <input
              type="text"
              value={configuration.webhookId ?? ""}
              onChange={(event) => setConfiguration({ ...configuration, webhookId: event.target.value })}
              placeholder="Webhook ID from PayPal Developer Dashboard"
            />
          </label>
        </>
      )}
      {setting.provider === "OPAY" && (
        <label className="catalog-field">
          OPay API base URL
          <input
            type="url"
            value={configuration.baseUrl ?? ""}
            onChange={(event) => setConfiguration({ ...configuration, baseUrl: event.target.value })}
            placeholder="https://liveapi.opaycheckout.com"
          />
        </label>
      )}
      <div className="gateway-settings-footer">
        <label className="gateway-toggle">
          <input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} disabled={!enabled} />
          <span>Default provider</span>
        </label>
        <button className="admin-secondary-button" type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </div>
    </form>
  );
}
