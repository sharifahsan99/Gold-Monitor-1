import { GoldPriceUpdatedEventPayload } from "./types";
import { Logger } from "../logs/Logger";

export type GoldPriceUpdatedSubscriber = (event: GoldPriceUpdatedEventPayload) => void | Promise<void>;

export class EventDispatcher {
  private static instance: EventDispatcher;
  private subscribers: Set<GoldPriceUpdatedSubscriber> = new Set();
  private logger = Logger.getInstance();

  private constructor() {}

  public static getInstance(): EventDispatcher {
    if (!EventDispatcher.instance) {
      EventDispatcher.instance = new EventDispatcher();
    }
    return EventDispatcher.instance;
  }

  /**
   * Register a subscriber for the GoldPriceUpdated event.
   */
  public subscribe(subscriber: GoldPriceUpdatedSubscriber): () => void {
    this.subscribers.add(subscriber);
    this.logger.info("EventDispatcher", `New event subscriber registered. Total subscribers: ${this.subscribers.size}`);

    // Return unsubscribe function
    return () => {
      this.subscribers.delete(subscriber);
      this.logger.info("EventDispatcher", `Event subscriber unsubscribed. Remaining subscribers: ${this.subscribers.size}`);
    };
  }

  /**
   * Dispatch the GoldPriceUpdated event to all active subscribers.
   */
  public async dispatchGoldPriceUpdated(payload: GoldPriceUpdatedEventPayload): Promise<void> {
    this.logger.info(
      "EventDispatcher",
      `Dispatching GoldPriceUpdated Event (${payload.eventId}) for ${payload.countryCode} [${payload.updatedKaratsCount} rates updated].`
    );

    for (const subscriber of this.subscribers) {
      try {
        await subscriber(payload);
      } catch (err: any) {
        this.logger.error("EventDispatcher", `Error in subscriber execution for event ${payload.eventId}: ${err?.message || err}`);
      }
    }
  }

  public getSubscriberCount(): number {
    return this.subscribers.size;
  }
}
