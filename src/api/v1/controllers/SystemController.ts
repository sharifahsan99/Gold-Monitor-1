import { Request, Response } from "express";
import { PublicApiService } from "../services/PublicApiService";
import { sendSuccess, sendError } from "../../common/response";

export class SystemController {
  private service = PublicApiService.getInstance();

  public getStatus = (req: Request, res: Response) => {
    try {
      const status = this.service.getSystemStatus();
      return sendSuccess(res, status, "System and scheduler status retrieved successfully");
    } catch (err: any) {
      return sendError(res, err?.message || "Failed to retrieve system status", 500);
    }
  };

  public getProviders = (req: Request, res: Response) => {
    try {
      const providers = this.service.getProviders();
      return sendSuccess(res, providers, "Provider health and metrics retrieved successfully");
    } catch (err: any) {
      return sendError(res, err?.message || "Failed to retrieve providers", 500);
    }
  };
}
