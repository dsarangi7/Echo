import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { IcpLine } from "../src/components/IcpLine";
import { icpShows } from "../src/ui/icp";

describe("ICP filing number", () => {
  it("links to the ministry on the registered domain and its subdomains", () => {
    const html = renderToStaticMarkup(<IcpLine host="echo.example.cn" hosts={["example.cn"]} />);
    expect(html).toContain("粤ICP备2025451734号-1");
    expect(html).toContain('href="https://beian.miit.gov.cn/#/Integrated/index"');
    expect(html).toContain('target="_blank"');
    expect(icpShows("EXAMPLE.cn", ["example.cn"])).toBe(true);
  });
  it("does not claim the number for an address it was not filed for", () => {
    for (const host of ["dsarangi7.github.io", "echo-psi-ashen.vercel.app", "localhost", "notexample.cn", ""]) {
      expect(icpShows(host, ["example.cn"]), host).toBe(false);
      expect(renderToStaticMarkup(<IcpLine host={host} />), host).toBe("");
    }
  });
});
