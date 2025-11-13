import { loadConfigurationFile } from "./config";
import { Exception } from "./exception";
import { config } from "./config";
import get from "lodash.get";

const settingsFileName = config("APPLICATION_SETTING_FILE");
console.log('setting file name', settingsFileName)  // Get the config file name from the env
const settings = loadConfigurationFile(settingsFileName); // Load the configuration file

if (!settings) {
  throw new Exception(`Application setting config file ${settingsFileName} not found`);
}

export function setting(varname: string) {
  if(!varname){
    return settings;
  }
  const value = get(settings, varname)
  if (value === undefined) {
    throw new Exception(`Config error - Missing or invalid setting ${varname}`);
  }
  return value;
}