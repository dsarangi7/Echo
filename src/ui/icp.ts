/**
 * Website filing number (ICP 备案号). It belongs to one domain and has to stand at the bottom
 * of that site's front page, with a link to the ministry.
 *
 * On any other address the number would be a false claim, so it shows only on the hosts below
 * and never inside the store apps, which need an app filing (APP 备案) of their own.
 */
export const ICP_NUMBER = "粤ICP备2025451734号-1";
export const ICP_LINK = "https://beian.miit.gov.cn/#/Integrated/index";

/** The registered domain, without www. Subdomains count too. Waiting for the owner to name it. */
export const ICP_HOSTS: readonly string[] = [];

export function icpShows(hostname: string, hosts: readonly string[] = ICP_HOSTS): boolean {
  const host = hostname.toLowerCase();
  return hosts.some((filed) => host === filed || host.endsWith(`.${filed}`));
}
