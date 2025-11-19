# Setup and Deployment

This setup folder contains scripts and configuration files to set up and deploy the application.

## Prerequisites

- **Git**: Ensure you are on the correct branch before running any setup scripts.
- **Node.js**: Node.js and Yarn should be installed.
- **Python**: Python 3 is required with a virtual environment (`venv`) in the project root.
- **PM2**: Used for process management in production.

## Usage

1. Run `platform.sh` from the root directory to build the project and start the application.

    ```bash
    ./platform.sh
    ```

2. After that, run `install.sh` from the root directory to install project-related dependencies.

    ```bash
    ./install.sh
    ```

Ensure the correct branch and run these scripts after cloning the repository or pulling changes.
