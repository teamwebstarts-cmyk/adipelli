#!/bin/bash

# Check if the script is being run as root (using sudo)
if [[ $EUID -eq 0 ]]; then
    echo "Running as root (sudo)" 1>&2
else
    echo "$0 must be run as root (sudo)" 1>&2
    exit 1
fi

# new_user should be passed as an argument
new_user=${1:-"skillr"}
student_user="student"
exec_user="execution"

exec_folder="/home/$exec_user/skillr"
yarn_version="4.3.1"

# deploy bundles are placed here. give read access
chmod o+rx /home/azureuser

# Step: Create a new user and add to the sudo group
if id "$new_user" &>/dev/null; then
    echo "User $new_user already exists, skipping user creation."
else
    adduser --disabled-password --gecos "" $new_user
    usermod -aG sudo $new_user
    echo "$new_user ALL=(ALL) NOPASSWD:ALL" | sudo tee /etc/sudoers.d/$new_user
    echo "User $new_user created and granted sudo privileges."
fi

# Step: Set up the 'student' user
if id "$student_user" &>/dev/null; then
    echo "User $student_user already exists, skipping user creation."
else
    echo "Creating the $student_user user."
    adduser --disabled-password --gecos "" $student_user
    echo "Student user created."
fi

# Step: Set up the 'execution' user 
if id "$exec_user" &>/dev/null; then
    echo "User $exec_user already exists, skipping user creation."
else
    echo "Creating the $exec_user user."
    adduser --disabled-login --gecos "" $exec_user
    echo "Student user created with disabled login."
fi

# Step: Set permissions
mkdir -p "$exec_folder"
mkdir -p "$exec_folder/scripts" #setup the scripts folder for student
chown -R skillr "$exec_folder"
chmod o+rx "/home/$exec_user"

#install python
apt update
apt install -y python3.12-venv

# Install Node.js using nodesource setup script
curl -sL https://deb.nodesource.com/setup_20.x -o nodesource_setup.sh
bash nodesource_setup.sh
apt install -y nodejs
apt install acl

# Install global npm packages
npm install -g typescript yarn pm2

# Set Yarn version
yarn set version "$yarn_version"

# Install k6
gpg -k
gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
apt-get update
apt-get install -y k6

echo "User setup, permissions, and installations completed."
