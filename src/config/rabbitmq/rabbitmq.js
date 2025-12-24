// import amqp from "amqplib";

// let channel;
// let connection;

// export const connectRabbitMQ = async () => {
//   try {
//     connection = await amqp.connect(process.env.RABBITMQ_URL);
//     channel = await connection.createChannel();
//     console.log("🐇 RabbitMQ connected");

//     connection.on("close", () => console.log("RabbitMQ connection closed"));
//     connection.on("error", (err) => console.error(" RabbitMQ error:", err));
//   } catch (err) {
//     console.error("Failed to Connect rabbitmq!", err);
//     throw err;
//   }
// };

// export const getChannel = () => {
//   if (!channel) {
//     throw new Error(
//       "RabbitMq channel not initialized first call the connectRabbitMQ method!"
//     );
//   }
//   return channel;
// };

// config/rabbitmq/rabbitmq.js
import amqp from "amqplib";

let channel;
let connection;

export const connectRabbitMQ = async () => {
  // const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://rabbitmq";
  // const RABBITMQ_URL = "amqp://host.docker.internal"; // TODO: comment this if running docker container 
  const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://admin:admin@rabbitmq:5672";

  let retries = 10; // retry 10 times before failing
  while (retries) {
    try {
      connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();

      await channel.assertExchange("dealer.service.events", "topic", {
        durable: true,
      });

      console.log("RabbitMQ connected successfully");
      connection.on("close", () =>
        console.log("RabbitMQ connection closed")
      );
      connection.on("error", (err) => console.error("RabbitMQ error:", err));
      return; // success, exit loop
    } catch (err) {
      console.log(
        `Failed to connect to RabbitMQ! Retries left: ${retries - 1}`
      );
      retries -= 1;
      await new Promise((res) => setTimeout(res, 5000)); // wait 5 seconds
    }
  }

  throw new Error("Could not connect to RabbitMQ after multiple retries.");
};

export const getChannel = () => channel;
