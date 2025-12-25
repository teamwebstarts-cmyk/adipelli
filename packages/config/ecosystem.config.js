const cwd = `${__dirname}/..`;  // Set current working directory to the parent directory
const MemorySlabs = {
  ULTRA: "512M",
};

// Server configuration
module.exports = {
  apps: [
    // Node.js Server
    {
      name: "server",
      script: "../apps/service-backend/dist/index.js",  // Path to the server script
      cwd,  // Set the working directory
      max_memory_restart: MemorySlabs.ULTRA,  // Restart if memory exceeds 512MB
      watch: ["apps/service-backend/dist/server.js"],  // Watch for changes in the dist folder
      watch_delay: 10000,  // Delay between restarts
      env_production: {
        NODE_ENV: "production",
      },
      env_staging: {
        NODE_ENV: "staging",
      },
      env_development: {
        NODE_ENV: "development",
      },
      instance_var: "INSTANCE_ID",  // PM2-specific instance variable
      restart_delay: 1000,  // Delay between restarts
    },
  ],
};