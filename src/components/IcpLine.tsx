import { platform } from "../native/platform";
import { ICP_HOSTS, ICP_LINK, ICP_NUMBER, icpShows } from "../ui/icp";

/** 网页底部工信部备案号 */
export function IcpLine({ host = typeof location === "undefined" ? "" : location.hostname, hosts = ICP_HOSTS }: { host?: string; hosts?: readonly string[] }) {
  if (platform() !== "web" || !icpShows(host, hosts)) return null;
  return (
    <p className="icp-line">
      <a href={ICP_LINK} target="_blank" rel="noreferrer" lang="zh-CN">
        {ICP_NUMBER}
      </a>
    </p>
  );
}
