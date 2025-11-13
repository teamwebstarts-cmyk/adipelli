import { exec  } from "child_process";
import { promisify } from "util";
import { Exception } from './exception'; // Assuming you have an Exception class
import logger from './logger'; // Assuming you have a logger utility
import { stderr, stdout } from "process";

// Promisify the exec function
const promisifiedExec = promisify(exec);

// Execute a shell command and return its stdout
export async function execCommand(cmd: string): Promise<string> {
  try {
    const { stdout, stderr } = await  promisifiedExec(cmd);
    if (stderr) {
      logger.warn("execCommand had stderr", cmd, stderr, "ignored");
    }
    return stdout;
  } catch (error) {
    throw new Exception("Error executing command", error,cmd, stderr, stdout);
  }
}

// Fetch user information using the username
export async function getUserInfo(username: string): Promise<{ username: string, uid: number, gid: number } | null> {
  try {
    const stdout = await execCommand(`getent passwd ${username}`);
    const userInfo = stdout.split(':');
    
    if (userInfo.length > 0) {
      return {
        username: userInfo[0],
        uid: parseInt(userInfo[2]),
        gid: parseInt(userInfo[3]),
      };
    } else {
      throw new Exception("User not found", username);
    }
  } catch (error) {
    throw new Exception("Error fetching user info", error, username);
  }
}

// Fetch group information using the group name
export async function getGroupInfo(groupname: string): Promise<{ groupName: string, gid: number } | null> {
  try {
    const stdout = await execCommand(`getent group ${groupname}`);
    const groupInfo = stdout.split(':');
    
    if (groupInfo.length > 1) {
      return {
        groupName: groupInfo[0],
        gid: parseInt(groupInfo[2]),
      };
    } else {
      throw new Exception("Group not found", groupname);
    }
  } catch (error) {
    throw new Exception("Error fetching group info", error, groupname);
  }
}
