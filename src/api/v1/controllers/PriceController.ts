import { Request, Response } from "express";
import { PublicApiService } from "../services/PublicApiService";
import { sendSuccess, sendError } from "../../common/response";
import { normalizeCountryCode } from "../../common/middleware/validation";

export class PriceController {
  private service = PublicApiService.getInstance();

  public getCountries = (req: Request, res: Response) => {
    try {
      const countries = this.service.getCountries();
      return sendSuccess(res, countries, "Supported countries retrieved successfully");
    } catch (err: any) {
      return sendError(res, err?.message || "Failed to retrieve countries", 500);
    }
  };

  public getPrices = (req: Request, res: Response) => {
    try {
      const country = req.query.country as string;
      const currency = req.query.currency as string;
      const goldType = req.query.goldType as string;

      const prices = this.service.getLatestPrices({ country, currency, goldType });
      return sendSuccess(res, prices, "Latest gold prices retrieved successfully");
    } catch (err: any) {
      return sendError(res, err?.message || "Failed to retrieve latest gold prices", 500);
    }
  };

  public getCountryPrices = (req: Request, res: Response) => {
    try {
      const countryParam = req.params.country;
      const goldType = req.query.goldType as string;

      const result = this.service.getCountryPrices(countryParam, goldType);
      if (!result) {
        return sendError(
          res,
          `Gold price provider data for country '${countryParam}' was not found. Valid parameters: bd, bangladesh, usa, us, india, in, pakistan, pk, saudi-arabia, sa`,
          404
        );
      }

      return sendSuccess(res, result, `Latest gold prices for ${result.country} retrieved successfully`);
    } catch (err: any) {
      return sendError(res, err?.message || "Failed to retrieve country gold prices", 500);
    }
  };

  public getHistory = (req: Request, res: Response) => {
    try {
      const countryParam = req.params.country;
      const range = (req.query.rangeVal as string) || "30d";
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;
      const page = Number(req.query.pageVal) || 1;
      const limit = Number(req.query.limitVal) || 20;

      const result = this.service.getHistory(countryParam, range, startDate, endDate, page, limit);

      if (!result) {
        return sendError(res, `Historical records for country '${countryParam}' were not found`, 404);
      }

      return sendSuccess(
        res,
        result.items,
        `Historical gold prices for country '${result.countryCode}' (${range}) retrieved successfully`,
        result.meta
      );
    } catch (err: any) {
      return sendError(res, err?.message || "Failed to retrieve gold price history", 500);
    }
  };
}
