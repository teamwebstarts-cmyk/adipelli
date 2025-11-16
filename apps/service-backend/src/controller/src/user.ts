  import express, { Request, Response } from "express";
  import { Exception } from "../../utils/src/exception";
  import Crypt from "../../utils/src/crypt";
  import { authTokenizer } from "../../auth/src/tokenizers";
  import { json } from "../../middleware/src/middlewareFactory";
  import { getPartner } from "./authenticate";
  import { InferSchemaType } from "../../models/src";
  import { setting } from "../../utils/src/setting";
  import { yesno } from "../../utils/src/misc";
  import axios from "axios";
  import { config } from "../../utils/src/config";
  import { v4 as uuidv4 } from "uuid";
  const crypt = new Crypt();
  const router = express.Router();

  const add = async (req: Request) => {
    const { authType, authDetails, userDetails } = req.body;
    const User = (req as any).models.user;
    const organization = await getPartner(req);

    // Define a POJO of type IUser
    type IUser = InferSchemaType<typeof User.schema>; 

    const mappedOsUser = `intern_${uuidv4().slice(0, 8)}`;

    const newUser: IUser = {
      authType,
      _id:userDetails._id,
      id: authDetails.id,
      name: userDetails.name,
      orgId: organization._id,
      email: userDetails.email,
      role: userDetails.role,
      mappedOsUser,
    };

    try {
      switch (authType) {
        case "local":
          newUser.id = authDetails.username;
          newUser.local = {
            password: await crypt.encrypt(authDetails.password),
          };
          break;

        case "google":
          const payload = authTokenizer.verify(authDetails); // authDetails is token of an authentic google user
          newUser.id = payload.userId; // Extracted from the token payload
          break;

        default:
          throw new Exception("Invalid authentication type", Exception.Type.InvalidParam);
      }

      const disableIsolation = yesno(setting("solutionExecution.disableIsolation"))
      // Create OS user
      if(!disableIsolation){
        await axios.post(`${config("EXEC_SERVER_BASE_URL")}/user`, { mappedOsUser });
      }

      // Save the user to the database
      const userInstance = new  User(newUser);

      // Save the validated user instance to the database
      const savedUser = await userInstance.save();

      // Generate token for the new authentic solveit user
      const authToken = authTokenizer.generate({
        userId: savedUser.id, 
        authType: savedUser.authType,
        orgId: (organization._id as any).toString()
      });

      return { authToken: authToken };
    } catch (err: any) {
      console.error(err);
      throw new Exception(`User registration failed: ${err.message}`, Exception.Type.InternalError);
    }
  };

  const bulkAdd = async (req: Request) => {
    const { users } = req.body;
    const User = (req as any).models.user;
    const organization = await getPartner(req);

    if (!users || users.length === 0) {
      throw new Exception("No users provided", Exception.Type.InvalidParam);
    }

    type IUser = InferSchemaType<typeof User.schema>;

    const tokens: { email: string; authToken: string }[] = [];
    const errors: { email: string; error: string }[] = [];

    let internCount = await User.countDocuments({ role: "intern" });

    console.log("users from the sheet", users)
    for (const userDetails of users) {
      try {
        if (!userDetails.username || !userDetails.password || !userDetails.email || ! userDetails.name) {
          throw new Exception("Missing required fields (username, password, email)", Exception.Type.InvalidParam);
        }

        console.log("userDetails ", userDetails._id)
        internCount++; // Increment per user

        const mappedOsUser = `intern_${uuidv4().slice(0, 8)}`;

        // Valid schema fields
        const validFields: Partial<IUser> = {
          ...(userDetails._id ? { _id: userDetails._id } : {}),
          authType: "local",
          orgId: organization._id,
          email: userDetails.email,
          role: userDetails.role,
          id: userDetails.username,
          name: userDetails.name,
          local: {
            password: await crypt.encrypt(userDetails.password),
          },
          mappedOsUser,
        };

        // Extract extra fields
        const schemaKeys = new Set(Object.keys(validFields));
        const extraFields: Record<string, any> = {};

        for (const key in userDetails) {
          if (!schemaKeys.has(key)) {
            extraFields[key] = userDetails[key]; // Extra data store in extraFields
          }
        }

        // Attach extra fields
        const newUser: IUser & { extraFields?: Record<string, any> } = {
          ...validFields,
          extraFields, // Store extra fields separately
        };

        const disableIsolation = yesno(setting("solutionExecution.disableIsolation"))
        // Create OS user
        if(!disableIsolation){
          await axios.post(`${config("EXEC_SERVER_BASE_URL")}/user`, { mappedOsUser });
        }

        // Save user to DB
        const userInstance = new User(newUser);
        const savedUser = await userInstance.save();

        // Generate auth token
        const authToken = authTokenizer.generate({
          userId: savedUser.id,
          authType: savedUser.authType,
          orgId: (organization._id as any).toString()
        });

        tokens.push({ email: savedUser.email, authToken });
      } catch (error: any) {
        errors.push({ email: userDetails.email, error: error.message });
      }
    }

    return { tokens, errors };
  };

  const find = async (req: Request) => {
    const User = (req as any).models.user;
    const users = await User.find();
    return users;
  };

  const get = async (req: Request) => {
    const { id } = req.params;
    const User = (req as any).models.user;
    const user = await User.findById(id);
    return user; // user will be undefined or null if not found
  };


  router.post("/", json(add)); 
  router.post("/bulk", json(bulkAdd)); 
  router.get("/", json(find)); 
  router.get("/:id", json(get)); 

  export { router, add };
