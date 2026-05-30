import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export function loadProxies(file = path.join(ROOT, "proxies.txt")) {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [host, port, username, password] = line.split(":");
      return {
        host,
        port,
        username,
        password,
        server: `http://${host}:${port}`,
      };
    });
}

export function proxyLaunchOptions(proxy) {
  return {
    proxy: {
      server: proxy.server,
      username: proxy.username,
      password: proxy.password,
    },
  };
}
