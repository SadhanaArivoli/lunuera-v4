/*
 * Luna (voice + text guide) configuration.
 * The agent id is not a secret: it only lets a visitor start a conversation
 * with the public Luna agent. Leave agentId empty to switch Luna off; the
 * launcher then stays the simple, rule-based Guide link.
 */
window.LUNA_CONFIG = {
  agentId: "agent_6501m7xr0w0pfq2v3mp8cyjtgyqw",
  scriptPath: "vendor/elevenlabs-convai/index.js",
  avatarPath: "assets/luna-og-icon.png",
};
