import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These two settings stop `npm run dev` from creating AGENTS.md.
  // Our rules are in CLAUDE.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
