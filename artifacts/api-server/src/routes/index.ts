import { Router, type IRouter } from "express";
import healthRouter from "./health";
import systemsRouter from "./systems";
import patchesRouter from "./patches";
import alertsRouter from "./alerts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(systemsRouter);
router.use(patchesRouter);
router.use(alertsRouter);
router.use(dashboardRouter);

export default router;
