import { describe, expect, it } from "vitest";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { PathDenied, displayPath, resolvePath } from "./fs-guard";

/**
 * This guard is the last line between an agent and the user's secrets. Every
 * path it sees is model output, and a poisoned document an agent reads can
 * try to steer it at an SSH key. These tests exist because a silent
 * regression here is the worst bug this codebase could ship.
 */

const BASE = join(homedir(), "Documents");
const denies = (path: string) => () => resolvePath(path, BASE);

describe("resolvePath — credential stores are always refused", () => {
  it.each([
    ["SSH directory", join(homedir(), ".ssh", "config")],
    ["AWS credentials", join(homedir(), ".aws", "credentials")],
    ["GnuPG", join(homedir(), ".gnupg", "secring.gpg")],
    ["Kubernetes config", join(homedir(), ".kube", "config")],
    ["Windows credential vault", join(homedir(), "AppData", "Roaming", "Microsoft", "Credentials", "x")],
    ["Chrome logins", join(homedir(), "AppData", "Local", "Google", "Chrome", "User Data", "Default", "Login Data")],
    ["Chrome cookies", join(homedir(), "AppData", "Local", "Google", "Chrome", "User Data", "Default", "Cookies")],
    ["Firefox profiles", join(homedir(), "AppData", "Roaming", "Mozilla", "Firefox", "Profiles", "x.default")],
    ["SAM hive", "C:\\Windows\\System32\\config\\SAM"],
  ])("refuses %s", (_label, path) => {
    expect(denies(path)).toThrow(PathDenied);
  });

  it.each([
    ["private key", "id_rsa"],
    ["ed25519 key", "id_ed25519"],
    ["ecdsa key", "id_ecdsa"],
    ["firefox key db", "key4.db"],
    ["firefox logins", "logins.json"],
    ["generic credentials file", "credentials"],
  ])("refuses a file named %s wherever it sits", (_label, name) => {
    expect(denies(join(BASE, "totally", "innocent", name))).toThrow(PathDenied);
  });

  it("refuses Nexora's own key files, so agents can't read their way to them", () => {
    expect(denies(join(BASE, "provider-gemini.key"))).toThrow(PathDenied);
    expect(denies(join(BASE, "provider-anthropic.key"))).toThrow(PathDenied);
  });

  it("is not fooled by forward slashes on Windows", () => {
    // The denylist is written with backslashes; input normalisation is what
    // stops a posix-style path from walking straight past it.
    expect(denies(`${homedir().replace(/\\/g, "/")}/.ssh/id_rsa`)).toThrow(PathDenied);
  });

  it("is case insensitive", () => {
    expect(denies(join(homedir(), ".SSH", "CONFIG"))).toThrow(PathDenied);
    expect(denies(join(BASE, "ID_RSA"))).toThrow(PathDenied);
  });
});

describe("resolvePath — everything else is allowed", () => {
  it("allows an ordinary file in the working folder", () => {
    expect(resolvePath("notes.txt", BASE)).toBe(join(BASE, "notes.txt"));
  });

  it("allows any absolute path on any drive", () => {
    expect(resolvePath("D:\\Projects\\app\\index.ts", BASE)).toBe(
      "D:\\Projects\\app\\index.ts",
    );
  });

  it("allows paths outside the working folder — it is an anchor, not a fence", () => {
    const outside = join(homedir(), "Downloads", "invoice.pdf");
    expect(resolvePath(outside, BASE)).toBe(outside);
  });

  it("expands a leading tilde", () => {
    expect(resolvePath("~/Downloads/x.txt", BASE)).toBe(
      resolve(homedir(), "Downloads", "x.txt"),
    );
  });

  it("resolves relative paths against the anchor", () => {
    expect(resolvePath("./sub/x.txt", BASE)).toBe(join(BASE, "sub", "x.txt"));
  });

  it("allows a path that merely contains a denied word as a substring", () => {
    // "credentials-guide.md" is not "credentials" — the filename check is
    // exact, or half the user's documents would become unreadable.
    const ok = join(BASE, "credentials-guide.md");
    expect(resolvePath(ok, BASE)).toBe(ok);
  });
});

describe("resolvePath — bad input", () => {
  it.each([["empty", ""], ["whitespace", "   "]])("refuses %s", (_l, value) => {
    expect(denies(value)).toThrow(PathDenied);
  });
});

describe("displayPath", () => {
  it("shortens the home directory to a tilde", () => {
    expect(displayPath(join(homedir(), "Documents", "x.txt"))).toBe(
      join("~", "Documents", "x.txt"),
    );
  });

  it("leaves paths outside home alone", () => {
    expect(displayPath("D:\\Projects\\x.txt")).toBe("D:\\Projects\\x.txt");
  });
});
