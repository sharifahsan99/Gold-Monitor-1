import { Request, Response } from "express";
import { PublicApiService } from "../services/PublicApiService";
import { sendSuccess, sendError } from "../../common/response";

export class CalculatorController {
  private service = PublicApiService.getInstance();

  public calculate = (req: Request, res: Response) => {
    try {
      const countryCode = (req.query.countryCode as string) || "US";
      const weight = Number(req.query.weightNum);
      const unit = (req.query.unitClean as string) || "gram";
      const goldType = (req.query.goldTypeClean as string) || "24k";

      const result = this.service.calculate(countryCode, goldType, weight, unit);
      return sendSuccess(res, result, "Gold price calculation completed successfully");
    } catch (err: any) {
      return sendError(res, err?.message || "Failed to calculate gold price", 500);
    }
  };
}
