import { describe, expect, it } from "vitest";
import { DEFAULT_TEXTS, parseAttributes, resolveSettings } from "../config.js";

function source(attrs: Record<string, string>) {
  return { getAttribute: (name: string) => attrs[name] ?? null };
}

describe("parseAttributes", () => {
  it("parses booleans, JSON and enums, leaving absent attributes undefined", () => {
    const attrs = parseAttributes(
      source({
        "agent-id": "agent_1",
        transcript: "false",
        consent: "",
        "dynamic-variables": '{"plan":"pro"}',
        position: "top-left",
        "proactive-delay": "7",
      }),
    );
    expect(attrs.agentId).toBe("agent_1");
    expect(attrs.transcript).toBe(false);
    expect(attrs.consent).toBe(true); // bare attribute enables, HTML boolean convention
    expect(attrs.textInput).toBeUndefined();
    expect(attrs.dynamicVariables).toEqual({ plan: "pro" });
    expect(attrs.position).toBe("top-left");
    expect(attrs.proactiveDelaySeconds).toBe(7);
  });

  it("drops invalid JSON and invalid positions", () => {
    const attrs = parseAttributes(
      source({ "dynamic-variables": "{oops", position: "middle", "proactive-delay": "soon" }),
    );
    expect(attrs.dynamicVariables).toBeUndefined();
    expect(attrs.position).toBeUndefined();
    expect(attrs.proactiveDelaySeconds).toBeUndefined();
  });
});

describe("resolveSettings", () => {
  it("applies defaults when nothing is configured", () => {
    const settings = resolveSettings(parseAttributes(source({})), null);
    expect(settings.agentName).toBe("Agent");
    expect(settings.transcript).toBe(true);
    expect(settings.textInput).toBe(true);
    expect(settings.micMuting).toBe(true);
    expect(settings.consent).toBe(false);
    expect(settings.position).toBe("bottom-right");
    expect(settings.avatarUrl).toBeUndefined();
    expect(settings.launcherIconUrl).toBeUndefined();
    expect(settings.texts).toEqual(DEFAULT_TEXTS);
  });

  it("reads the stored avatar, under the page's own", () => {
    const image = { avatar: { type: "image" as const, url: "https://cdn.example.com/stored.png" } };
    expect(resolveSettings({}, image).avatarUrl).toBe("https://cdn.example.com/stored.png");
    expect(resolveSettings({ avatarUrl: "/page.png" }, image).avatarUrl).toBe("/page.png");
    const orb = { avatar: { type: "orb" as const, color_1: "#FF6600", color_2: "#003399" } };
    expect(resolveSettings({}, orb).orbColors).toEqual({ color1: "#FF6600", color2: "#003399" });
    expect(resolveSettings({}, orb).avatarUrl).toBeUndefined();
  });

  it.each([
    null,
    undefined,
    "https://cdn.example.com/a.png",
    { type: "image" },
    { type: "image", url: "http://cdn.example.com/a.png" },
    { type: "image", url: "javascript:alert(1)" },
    { type: "orb", color_1: "#ff6600" },
    { type: "orb", color_1: "#f60", color_2: "#003399" },
    { type: "orb", color_1: "red; } * { display: none", color_2: "#003399" },
    { type: "video", url: "https://cdn.example.com/a.mp4" },
  ])("keeps the default orb for an unset or unusable stored avatar: %j", (avatar) => {
    const settings = resolveSettings({}, { avatar } as never);
    expect(settings.avatarUrl).toBeUndefined();
    expect(settings.orbColors).toBeUndefined();
  });

  it("passes the avatar and launcher icon URLs through", () => {
    const settings = resolveSettings(
      parseAttributes(
        source({ "avatar-url": "https://cdn.example.com/a.png", "launcher-icon-url": "https://cdn.example.com/i.png" }),
      ),
      null,
    );
    expect(settings.avatarUrl).toBe("https://cdn.example.com/a.png");
    expect(settings.launcherIconUrl).toBe("https://cdn.example.com/i.png");
  });

  it("lets attributes win over remote config, which wins over defaults", () => {
    const settings = resolveSettings(
      parseAttributes(source({ "agent-name": "Aria", transcript: "true" })),
      {
        agent_name: "Remote",
        transcript_enabled: false,
        text_input_enabled: false,
        consent_required: true,
        greeting: "Hello from the dashboard",
      },
    );
    expect(settings.agentName).toBe("Aria"); // attribute wins
    expect(settings.transcript).toBe(true); // attribute wins
    expect(settings.textInput).toBe(false); // remote applies
    expect(settings.consent).toBe(true); // remote applies
    expect(settings.texts.greeting).toBe("Hello from the dashboard");
  });

  it("merges text contents with shortcut attributes on top", () => {
    const settings = resolveSettings(
      parseAttributes(
        source({
          greeting: "Hi!",
          "consent-text": "Custom terms",
          "text-contents": '{"startVoice":"Call us","greeting":"Ignored by shortcut"}',
        }),
      ),
      { text_contents: { poweredBy: "Powered by remote" } },
    );
    expect(settings.texts.greeting).toBe("Hi!");
    expect(settings.texts.startVoice).toBe("Call us");
    expect(settings.texts.consentBody).toBe("Custom terms");
    expect(settings.texts.poweredBy).toBe("Powered by remote");
    expect(settings.texts.consentTitle).toBe(DEFAULT_TEXTS.consentTitle);
  });
});
