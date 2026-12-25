import { platform } from "../../native/platform";
import { persisted } from "../../ui/persist";
import { One } from "../../ui/first";
import { Cross } from "../Icons";

const tipStore = persisted<{ closed: boolean }>("echo-install-tip", (raw) => ({ closed: (raw as { closed?: unknown } | null)?.closed === true }));

type Browser = { userAgent: string; maxTouchPoints?: number; standalone?: boolean };

/**
 * Only an iPhone or iPad browser needs telling: it never offers to install a site by itself.
 * WeChat and other apps' own browsers cannot do it at all, so the tip would only confuse there.
 */
export function canAddToHomeScreen(nav: Browser): boolean {
  const apple = /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1);
  return apple && nav.standalone !== true && /Safari\//.test(nav.userAgent) && !/MicroMessenger|QQ\/|Weibo|DingTalk|AlipayClient|FBAN|FBAV|Instagram|Line\//i.test(nav.userAgent);
}

/** Echo on an iPhone without the App Store. */
export function InstallTip() {
  const { closed } = tipStore.use();
  if (closed || platform() !== "web" || typeof navigator === "undefined" || !canAddToHomeScreen(navigator as Browser)) return null;
  return (
    <section className="install-tip" id="install-tip">
      <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} width="52" height="52" alt="" />
      <p>
        <b>
          <One en="Keep Echo on your iPhone" zh="把课猫放到 iPhone 桌面" />
        </b>
        <span>
          <One
            en={
              <>
                Tap Share <ShareMark />, then Add to Home Screen.
              </>
            }
            zh={
              <>
                点分享 <ShareMark />，再点「添加到主屏幕」。
              </>
            }
          />
        </span>
      </p>
      <button type="button" className="match-close" id="install-tip-close" aria-label="Close. 关闭" onClick={() => tipStore.write({ closed: true })}>
        <Cross size={14} />
      </button>
    </section>
  );
}

function ShareMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 10 H6 V21 H18 V10 H16 M12 15 V3 M8.5 6.5 L12 3 L15.5 6.5" />
    </svg>
  );
}
