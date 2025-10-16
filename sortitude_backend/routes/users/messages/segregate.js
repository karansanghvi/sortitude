const express = require("express");
const router = express.Router();
const segregateController = require('../../../controller/segregate');

router.get('/from', segregateController.getFromDate);

module.exports = router;