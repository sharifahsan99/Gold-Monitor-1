import { Router } from "express";
import { sendSuccess } from "../common/response";

export const v2Router = Router();

v2Router.get("/", (req, res) => {
  return sendSuccess(
    res,
    {
      version: "v2",
      status: "EXPERIMENTAL_PREVIEW",
      message: "API v2 architecture initialized. All current production capabilities are available under /api/v1/",
    },
    "GoldMonitor API v2 preview route"
  );
});
