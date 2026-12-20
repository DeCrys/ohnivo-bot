import { env } from "../env";
import { AppError } from "../errors";

export function getNvidiaApiKey(): string {
  const key = env.NVIDIA_API_KEY;
  if (key) return key;

  if (env.NODE_ENV === "development") {
    try {
      const fs = require("fs");
      const path = "c:\\Users\\hry15\\Desktop\\nvidia api key.txt";
      const fileKey = fs.readFileSync(path, "utf8").trim();
      if (fileKey) return fileKey;
    } catch {
      // The local development key file is optional.
    }
  }

  throw new AppError("config_missing", "NVIDIA_API_KEY is not configured");
}
