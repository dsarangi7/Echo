import { inStoreApp } from "../native/platform";
import { useState } from "react";
import { detectInAppBrowser, inAppBannerCopy, pageHttpsUrl } from "../ui/inAppBrowser";
import { Two } from "../ui/first";

type Props = {
  ua?: string;
  href?: string;
};

/** Mic guidance and a feedback address. Lives in Settings, not on the practice page. */
export function HelpBlock({ ua, href }: Props) {
  const agent = ua ?? (typeof navigator === "undefined" ? "" : navigator.userAgent);
  const page = href ?? (typeof location === "undefined" ? "" : location.href);
  const inApp = detectInAppBrowser(agent);
  const httpsUrl = pageHttpsUrl(page);
  const banner = inAppBannerCopy(inApp ?? "wechat");
  const [copied, setCopied] = useState(false);

  async function copyUrl() {
    if (!httpsUrl) return;
    try {
      await navigator.clipboard.writeText(httpsUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="help-block" id="help" aria-labelledby="help-title">
      <p className="theme-label" id="help-title">
        <Two en="Help" zh="帮助" />
      </p>
      {inStoreApp() ? null : <aside className="browser-banner" id="wechat-banner" role="note">
        <p className="zh">{banner.zh}</p>
        <p className="en">{banner.en}</p>
        {httpsUrl ? (
          <div className="browser-copy">
            <p className="url" id="wechat-url">
              {httpsUrl}
            </p>
            <button type="button" className="act ghost" id="copy-https" onClick={() => void copyUrl()}>
              <Two en={copied ? "Copied" : "Copy link"} zh={copied ? "已复制" : "复制链接"} />
            </button>
          </div>
        ) : null}
      </aside>}
      <p className="help-mail" id="help-feedback">
        <Two en="Feedback" zh="建议" />
        <a id="help-email" href="mailto:dsarangi7@gmail.com">
          dsarangi7@gmail.com
        </a>
      </p>
      <p className="help-mail" id="help-privacy">
        <Two en="Privacy" zh="隐私" />
        <a id="privacy-policy" href={`${import.meta.env.BASE_URL}privacy/`}>
          Privacy policy
        </a>
      </p>
      <p className="help-mail" id="help-delete-data">
        <Two en="Delete data" zh="删除数据" />
        <a id="delete-data" href={`${import.meta.env.BASE_URL}delete-data/`}>
          Delete your data
        </a>
      </p>
    </section>
  );
}
