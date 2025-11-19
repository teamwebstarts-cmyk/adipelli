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
      script: "./packages/server/main/dist/server.js",  // Path to the server script
      cwd,  // Set the working directory
      max_memory_restart: MemorySlabs.ULTRA,  // Restart if memory exceeds 512MB
      watch: ["packages/server/main/dist"],  // Watch for changes in the dist folder
      watch_delay: 10000,  // Delay between restarts
      env_production: {
        NODE_ENV: "production",
        PYTHON: "/home/skillr/skillr/venv/bin/python3",
      },
      env_staging: {
        NODE_ENV: "staging",
        PYTHON: "/home/skillr/skillr/venv/bin/python3",
      },
      env_development: {
        NODE_ENV: "development",
        PYTHON: "/home/skillr/skillr/venv/bin/python3",
      },
      instance_var: "INSTANCE_ID",  // PM2-specific instance variable
      restart_delay: 1000,  // Delay between restarts
    },
    // execution server
    {
      name: "exec",
      script: "./packages/server/exec/dist/server.js",  // Path to the exec server script
      cwd,  // Set the working directory
      max_memory_restart: MemorySlabs.ULTRA,  // Restart if memory exceeds 512MB
      watch: ["packages/server/exec/dist"],  // Watch for changes in the dist folder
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
    // chatbot server
    {
      name: "chatbot",
      script: "./packages/python/server/chatServer.py",  // Path to the Python script
      cwd,  // Set the working directory
      interpreter: "/home/skillr/skillr/venv/bin/python3",  // Specify the interpreter
      max_memory_restart: MemorySlabs.ULTRA,
      watch: ["scripts"],  // Watch for changes in the scripts folder
      restart_delay: 5000,  // Delay between restarts
      env: {
        PYTHON_ENV: "production",  // Environment variables for Python
      },
    },
  ],
};
