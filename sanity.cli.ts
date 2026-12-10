import { defineCliConfig } from "sanity/cli";

// For `pnpm sanity …` commands (schema validate, documents validate, etc.).
export default defineCliConfig({
  api: {
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  },
});
