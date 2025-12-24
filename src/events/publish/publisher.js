import { getChannel } from "../../config/rabbitmq/rabbitmq.js";

export async function createDealerInfo(dealerData) {
  const channel = await getChannel();

  channel.publish(
    "dealer.service.events",
    "dealer.created",
    Buffer.from(JSON.stringify(dealerData)),
    { persistent: true }
  );
  console.log("dealer created events published.");
}
