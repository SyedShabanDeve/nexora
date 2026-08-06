import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * These branches can't all be exercised on one machine, which is exactly why
 * they need tests: the macOS and Linux paths ship without ever having run
 * here. `platform` is read at import time, so each case loads the module
 * fresh under a mocked OS.
 */

async function loadAs(os: NodeJS.Platform) {
  vi.resetModules();
  vi.doMock("node:os", () => ({ platform: () => os }));
  return import("./platform");
}

afterEach(() => {
  vi.doUnmock("node:os");
  vi.resetModules();
});

describe("launchCommand", () => {
  it("uses cmd's `start`, with the empty title argument, on Windows", async () => {
    const { launchCommand } = await loadAs("win32");
    // Without the "" first argument, `start` treats the quoted app name as a
    // window title and opens a console instead of the app.
    expect(launchCommand("notepad")).toBe('start "" "notepad"');
  });

  it("uses `open -a` on macOS", async () => {
    const { launchCommand } = await loadAs("darwin");
    expect(launchCommand("Safari")).toBe('open -a "Safari"');
  });

  it("passes arguments through --args on macOS", async () => {
    const { launchCommand } = await loadAs("darwin");
    expect(launchCommand("Safari", "https://nexora.ai")).toBe(
      'open -a "Safari" --args https://nexora.ai',
    );
  });

  it("treats the name as an executable on Linux", async () => {
    const { launchCommand } = await loadAs("linux");
    expect(launchCommand("firefox", "--new-window")).toBe('"firefox" --new-window');
  });

  it("does not leave a trailing space when there are no arguments", async () => {
    for (const os of ["win32", "darwin", "linux"] as const) {
      const { launchCommand } = await loadAs(os);
      expect(launchCommand("code")).toBe(launchCommand("code").trim());
    }
  });

  it("quotes app names containing spaces", async () => {
    const { launchCommand } = await loadAs("darwin");
    expect(launchCommand("Visual Studio Code")).toContain('"Visual Studio Code"');
  });
});

describe("naming", () => {
  it.each([
    ["win32", "Explorer", "Windows"],
    ["darwin", "Finder", "macOS"],
    ["linux", "your file manager", "Linux"],
  ] as const)("calls things by their name on %s", async (os, manager, osName) => {
    const mod = await loadAs(os);
    expect(mod.FILE_MANAGER).toBe(manager);
    expect(mod.OS_NAME).toBe(osName);
  });
});

describe("drivesCommand", () => {
  it("uses wmic on Windows", async () => {
    const { drivesCommand } = await loadAs("win32");
    expect(drivesCommand()).toContain("logicaldisk");
  });

  it.each(["darwin", "linux"] as const)("uses df on %s", async (os) => {
    const { drivesCommand } = await loadAs(os);
    expect(drivesCommand()).toBe("df -h");
  });
});
