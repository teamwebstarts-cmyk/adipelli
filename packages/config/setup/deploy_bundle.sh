#!/bin/bash

# Check if the script is being run as skillr user
if [[ $USER == "skillr" ]]; then
    echo "Running as skillr user"
else
    echo "This script must be run as skillr user" 1>&2
    exit 1
fi

# Variables
skillr_user="skillr"
student_user="student"
exec_user="execution"


skillr_target="/home/$skillr_user/skillr"
execScripts="/home/$exec_user/skillr/scripts" #remove the execution juse use scripts
deploy_bundle="/home/azureuser/skillr_deploy.tar.gz"

# Input validation
cmd=$0
error() {
  {
     echo "Error: $@"
     echo "Usage: $cmd [environment] s [e] [c]"
     echo "  Environment options: d (development), s (staging), p (production)"
     echo "  Servers: 's' = server, 'e' = exec, 'c' = chatbot"
  } 1>&2
  exit 1
}

# Validate argument count
if [ $# -lt 2 ]; then
  error "Invalid number of arguments. At least 2 required."
fi

# Parse environment flag (first argument)
case "$1" in
  d) NODE_ENV_VALUE="development" ;;
  s) NODE_ENV_VALUE="staging" ;;
  p) NODE_ENV_VALUE="production" ;;
  *) error "Invalid environment option: $1 (Use 'd' for development, 's' for staging, 'p' for production)" ;;
esac
shift # Remove first argument (environment flag)

# Initialize servers list
servers=""
delim=""

# Parse arguments
for arg in "$@"; do
  case "$arg" in
    s) servers="${servers}${delim}server"; delim="," ;;
    e) servers="${servers}${delim}exec"; delim="," ;;
    c) servers="${servers}${delim}chatbot"; delim="," ;;
    *) error "Invalid server option: $arg" ;;
  esac
done

# Check if any servers are provided
if [ -z "$servers" ]; then
  error "No server specified. Please provide at least one server option (s, e, or c)."
fi

# Ensure the tar.gz file exists and provide permissions
cd /home/skillr || error "Failed to change directory to /home/skillr."

# Extract tar.gz
echo "Extracting tar.gz file..."
tar -xzf "$deploy_bundle" || { echo "Error: Extraction failed."; exit 1; }

# Move the extracted bundle to the target
# Clear target area
if [ -d "$skillr_target" ]; then
    echo "Deleting existing $skillr_target folder..."
    rm -rf $skillr_target || { echo "Error: Failed to delete existing $skillr_target folder."; exit 1; }
fi
mv skillr_deploy $skillr_target || error "Failed to move the folder : $skillr_deploy"
echo "successfully moved folder to $skillr_target"

# Ensure skillr folder exists
if [ ! -d "$skillr_target" ]; then
    error "$skillr_target folder not found!"
fi

# Setup virtual environment
echo "Setting up virtual environment..."
cd "$skillr_target"
python3 -m venv venv || error "Failed to create virtual environment."
source venv/bin/activate

# Upgrade pip
pip install --upgrade pip || error "Failed to upgrade pip."

# Install Python dependencies
echo "Installing dependencies..."
venv/bin/pip install -r $skillr_target/packages/python/server/requirement.txt || error "Failed to install dependencies."

echo "Copying execution.py to student user execution directory..."
cp "$skillr_target/packages/python/execute/execution.py" "$execScripts"
cp "$skillr_target/packages/python/execute/requirement.txt" "$execScripts"

(
  cd /home/"$exec_user"
  sudo -u "$exec_user" bash <<EOF
mkdir -p tmp
python3 -m venv venv &&
venv/bin/pip install -r "$execScripts/requirement.txt"
EOF
)

#provide skillr user ownership of newly created folder in execution user
chown -R "/home/$exec_user/skillr"

# Ensure correct directory before running PM2
echo "Navigating to $skillr_target before running PM2..."
cd "$skillr_target" || error "Failed to navigate to "$skillr_target

#allowing to run spawn childprocess
sudo setcap cap_setuid,cap_setgid+ep /usr/bin/node

source venv/bin/activate 
python3 "$skillr_target/packages/python/server/vectorBuilder.py"

# Run ecosystem.config.js using PM2 for selected apps
echo "Starting selected applications using PM2..."

PM2_CMD="pm2 start config/ecosystem.config.js --only $servers --env $NODE_ENV_VALUE"
echo "Executing: $PM2_CMD"

# Execute PM2 Command
$PM2_CMD || error "Failed to start applications with PM2."

# Wait for 5 seconds, then save PM2 process list
echo "Waiting for 5 seconds before saving PM2 process list..."
sleep 5
pm2 save || error "PM2 save failed."

echo "Setup completed successfully!"
