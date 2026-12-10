import {expect,it,vi} from "vitest";
import {captureSiteError} from "./site-error-report-client";
import {playbackFailure} from "./science-media-diagnostics-client";

vi.mock("./site-error-report-client", async (load) => ({
  ...await load<typeof import("./site-error-report-client")>(),
  captureSiteError:vi.fn(() => "172a2862-32e8-4cfd-9388-b8abb972c89b"),
}));

it("reports a playback failure with an allowlisted cause and does not report an abort", () => {
  expect(playbackFailure(false,1)).not.toContain("排查编号");
  expect(captureSiteError).not.toHaveBeenCalled();
  expect(playbackFailure(false,3)).toContain("排查编号：172a2862-32e8-4cfd-9388-b8abb972c89b");
  expect(captureSiteError).toHaveBeenLastCalledWith({feature:"video",stage:"play",issue:"media_decode"});
  expect(playbackFailure(true)).toContain("未能解出画面");
  expect(captureSiteError).toHaveBeenLastCalledWith({feature:"video",stage:"play",issue:"media_no_picture"});
});
