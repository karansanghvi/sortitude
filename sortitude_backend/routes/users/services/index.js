const express = require("express");
const router = express.Router();
const servicesController = require('../../../controller/services');

router.post('/categorize', servicesController.postCategorizeMails);
router.post('/summarize', servicesController.postSummarizeMails);

router.get('/summary', servicesController.getSummaryData);



module.exports = router;