module.exports = {
  apps: [
    {
      name: "live-sports",
      cwd: "/var/www/nextjs",
      script: "npm",
      args: "start",
      env: {
        NODE_ENV: "production",
        SCRAPER_PROVIDER: "proxy",
        SCRAPER_API_BASE: "http://127.0.0.1:8100",
      }
    }
  ]
};
