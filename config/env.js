import "dotenv/config";

const REQUIRED_VARS = [
  "MISTRAL_API_KEY",
  "GROQ_API_KEY",
  "SUPABASE_URL",
  "SUPABASE_ANON_KEY",
];

for (const key of REQUIRED_VARS) {
  if (!process.env[key]) {
    console.error(`❌ Missing required environment variable: ${key}`);
    console.error(`   Check your .env file and make sure ${key} is set.`);
    process.exit(1);
  }
}

const config = {
  port: parseInt(process.env.PORT || "4000", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  isDev: process.env.NODE_ENV !== "production",

  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",

  mistral: {
    apiKey: process.env.MISTRAL_API_KEY,
  },

  groq: {
    apiKey: process.env.GROQ_API_KEY,
  },

  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
  },
};

export default config;  // ← this line MUST be here