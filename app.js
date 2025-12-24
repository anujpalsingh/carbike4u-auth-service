import express from "express";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import cors from "cors";
import User from './src/models/user/User.js';
import {getChannel} from './src/config/rabbitmq/rabbitmq.js';
import userAuthRoutes from './src/routes/public.routes.js';

dotenv.config();
const app = express();

const CorsOptions = {
  origin: "*",
  credentials: true,
};

app.use(cors(CorsOptions));

app.use(
  bodyParser.urlencoded({
    parameterLimit: 100000,
    limit: "500mb",
    extended: true,
  })
);

app.use(bodyParser.json({ limit: "500mb", type: "application/json" }));

app.use('/user',userAuthRoutes);
// app.get("/auth-service-temp/test", (req, res) => {
//   res.json({ message: "AUTH SERVICE REAL ENDPOINT WORKING" });
// });

export default app;
