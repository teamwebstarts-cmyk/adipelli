To configure the server, do the following.
* Copy .env.sample as .env. Make changes for the server URLs, access and secret keys as needed.
* This should not change from builds. So, it should remain generally the same unless there is an architectural change, or server reconfiguration
 The settings.json file contains the defaults application settings. Settings can evolve as new features are added and refined. To customize the settings, do the following:
* Copy settings.json file as, say customized.settings.json. Change the `SETTINGS_FILE` variable in the config value to point to `customized.settings.json` instead of `settings.json`.
* Edit  `customized.settings.json` as needed.
